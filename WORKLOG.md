# Project Worklog — CIN & LLPIN Checker (`filesure.in`)

---

## Phase 0: Domain Research & Test Specification

### 1. What Was Built
- Completed domain research verifying Indian **CIN** (21-character Corporate Identity Number), **LLPIN** (Limited Liability Partnership Identification Number, `AAA-1234`), and non-CIN/non-LLPIN lookalike identifiers (**PAN**, **GSTIN**, **FCRN**) against MCA (`mca.gov.in`) concepts, government registry datasets (`dpiit.gov.in`, `mospi.gov.in`, `ddvat.gov.in`, `pib.gov.in`, `data.gov.in`), and established Indian corporate compliance references.
- Documented all findings, confidence ratings, explicit source disagreements (`FLC`, `GAP`/`GAT`, `PN`/`TZ`/`LH` RoC codes, FCRN formatting variants), normalization rules, multi-fault reporting rules, duplicate handling, and **30 concrete test cases** in `docs/format-research.md`.
- Initialized the git repository and started `WORKLOG.md`. No application code was written in this phase.

### 2. Files Changed & What Each Does
- `docs/format-research.md`: Canonical specification of CIN, LLPIN, PAN/GSTIN/FCRN lookalike patterns, all 12 company type codes, all 38 state/RoC codes, source confidence & disagreements, normalization/error/limit rules, `filesure.in` audience/tone notes, and 30 test cases with expected outputs.
- `WORKLOG.md`: Phase-by-phase engineering worklog capturing each phase report.

### 3. Key Decisions & Why (Plain Language)
- **Resolve `FLC` transparently instead of picking a side silently:** Most Indian compliance sources define `FLC` as *"Financial Lease Company as Public Limited"*, whereas some secondary data sites describe it as *"Public subsidiary of a foreign company"*. Accepting `FLC` as valid while showing both meanings in the label prevents misleading a CA or lawyer.
- **Unify `GAP` and `GAT` descriptions:** Different guides call them *"General Association (Public/Private)"* or *"Public/Private Company Limited by Guarantee"*. Those describe the same legal structure under Indian company law, so we label them `"General Association — Public (Limited by Guarantee)"` and `"General Association — Private (Limited by Guarantee)"`.
- **Accept all 38 state and legacy RoC codes:** States like Odisha (`OD`/`OR`), Telangana (`TS`/`TG`), Chhattisgarh (`CT`/`CG`), Uttarakhand (`UT`/`UR`/`UK`), merged UTs (`DD`/`DN`), Ladakh (`LA`/`LH`), and legacy RoC offices (`PN` for Pune, `TZ` for Coimbatore) appear across historical MCA data. Rejecting older valid codes would falsely fail legitimate older companies.
- **Accept any 5-digit NIC code:** MCA does not retroactively update a company's CIN when MoSPI updates NIC tables (e.g., NIC-1998/2004/2008/2025), so rejecting unknown 5-digit numbers would reject valid companies.
- **Treat `L` + `PTC`/`OPC` as a warning, not an error:** Private and one-person companies cannot list equity shares on exchanges, so `L` is almost always a typo for `U`. However, private companies with listed debt securities can carry `L`, so flagging it as a warning alerts the user without falsely calling a real CIN invalid.
- **Recognize PAN, GSTIN, and FCRN lookalikes:** Users routinely paste the wrong registration number from a vendor sheet or PDF. Telling them *"Looks like a GSTIN, not a CIN or LLPIN"* is much faster to fix than saying *"Invalid length: 15 characters"*.
- **Keep year bounds dynamic (`1850` to current year):** Statutory Indian company registration began with the Companies Act of 1850, and using the current year dynamically avoids breaking every January 1st.

### 4. Checks Run & Real Output
- **Repository & Phase 0 workspace verification** (`Get-ChildItem -Recurse -Name; (Get-Content "docs/format-research.md").Count`):
  ```
  docs
  docs\format-research.md
  211
  ```
  Confirmed only `docs/format-research.md` exists (no app code created yet).
- **Test case count verification** (`(Select-String -Path "docs/format-research.md" -Pattern '^\| \d+ \|').Count`):
  ```
  30
  ```
  Confirmed 30 documented test cases (minimum required: 25).
- **Git initialization** (`git init`):
  ```
  Initialized empty Git repository in E:/cin checker/.git/
  ```

### 5. What You Should Test / Review by Hand
1. Review `docs/format-research.md` — especially Section 2.1 (`FLC`, `GAP`, `GAT`), Section 2.2 (all 38 state/RoC codes), Section 4 (PAN, GSTIN, FCRN lookalike formats), and Section 7 (the 30 test cases).
2. Confirm you are happy with displaying both interpretations for `FLC` and with the 10,000-line cap counting **non-blank lines** (while preserving original line numbers).

### 6. Open Doubts
1. **Rare legacy state codes outside the 38-code list:** Some secondary state/VAT tables list `UA` (Uttaranchal, alongside `UT`/`UR`/`UK`), `BH` (Bihar, alongside `BR`), `MI` (Mizoram, alongside `MZ`), `ME` (Meghalaya, alongside `ML`), and `MR` (Maharashtra, alongside `MH`). Right now, only the 38 codes in your brief are accepted; let me know if you want any of those legacy aliases accepted (or flagged with a specific hint) before Phase 1.
2. **Primary `mca.gov.in` code table gap:** While `mca.gov.in` documents the 21-character CIN structure, `AAA-1234` LLPIN, and `F` + 5-digit FCRN, it does not publish a single public HTML page enumerating every legacy 3-letter type code (`FLC`, `GAP`, `GAT`, `ULL`, `ULT`) or legacy RoC sub-codes (`PN`, `TZ`, `LH`). Those details rely on secondary Indian compliance portals and MCA-derived registry data (confidence rated **Medium** where applicable).
3. **`10,000`-line cap interpretation:** Should the 10,000-line cap count the first 10,000 **non-blank** entries or the first 10,000 **raw** lines (including blank lines)? Defaulting to **first 10,000 non-blank lines** (so blank separator lines from Excel don't waste budget) unless you prefer raw lines.
4. **FLLPIN lookalike:** Foreign LLPs use an FLLPIN (via MCA Form 27), whose exact prefix pattern is less uniformly documented publicly than FCRN (`F0xxxx`); we have not added a separate FLLPIN lookalike matcher yet to avoid false guesses.


---

## Phase 1: Pure TypeScript Parsing Engine & Unit Tests

### 1. What Was Built
- Built the pure TypeScript CIN & LLPIN parsing, normalization, multi-fault validation, lookalike detection, duplicate tracking, and formula-safe CSV export engine inside `lib/` with zero React or DOM dependencies.
- Configured TypeScript in `strict` mode (`noUncheckedIndexedAccess: true`) and Vitest (`vitest.config.ts`).
- Wrote 24 unit test cases across 3 test files (`tests/unit/normalize.test.ts`, `tests/unit/parser.test.ts`, `tests/unit/csv.test.ts`) covering all 12 company types, all 45 state/RoC codes, year boundaries, unknown NIC codes, `L` + `PTC`/`OPC` warnings, multi-fault CIN lines, OCR character hints, `AAA1234` missing-hyphen suggestion, PAN/GSTIN/FCRN lookalikes, blank lines, duplicate line tracking, the 10,000-line processing cap, and spreadsheet CSV formula injection escaping.

### 2. Files Changed & What Each Does
- `package.json` & `package-lock.json`: Minimal Phase 1 Node/TypeScript/Vitest setup (`typescript`, `vitest`, `@types/node`).
- `tsconfig.json`: Strict TypeScript configuration covering `lib/`, `tests/`, and `vitest.config.ts`.
- `vitest.config.ts`: Vitest configuration running unit tests under `tests/unit/`.
- `.gitignore`: Ignores `node_modules/`, build outputs, and test artifacts.
- `lib/types.ts`: All strict interfaces (`ParsedLineResult`, `CinSegment`, `BatchParseResult`, `BatchSummary`, `NormalizationInfo`, `LineFault`, `LineWarning`, `LookalikeMatch`).
- `lib/constants.ts`: Verified lookup tables for all 45 state/RoC codes, all 12 company types (including the `FLC` source-disagreement note and unified `GAP`/`GAT` labels), legacy hints (`UA`, `BH`, `MI`, `ME`, `MR`), and constants (`MIN_INCORPORATION_YEAR = 1850`, `DEFAULT_MAX_LINES = 10_000`, `NOT_PART_OF_LLPIN`).
- `lib/ocrHints.ts`: Shared helper producing plain-language character confusion hints (e.g., `O` -> `0`, `1` -> `I or L`).
- `lib/normalize.ts`: Line normalizer stripping invisible Unicode chars, normalizing exotic spaces, trimming, removing list prefixes (`1. `, `2) `, `(1) `, `- `, `• `, `* `), stripping surrounding Excel quotes and trailing commas/semicolons, uppercasing, and recording a human-readable change summary.
- `lib/parser.ts`: `parseSingleLine` and `parseBatch` validating all 6 CIN segments independently (reporting all faults on a line), LLPIN rules (`AAA-1234` + missing hyphen `AAA1234`), PAN/GSTIN/FCRN lookalikes, `L` + `PTC`/`OPC` warnings, duplicate line tracking, blank-line skipping with preserved line numbers, and the 10,000 non-blank line cap.
- `lib/csv.ts`: `escapeCsvCell` (neutralizing `=`, `+`, `-`, `@`, `\t`, `\r` formula triggers) and `resultsToCsv`.
- `lib/index.ts`: Barrel export for the `lib/` engine.
- `tests/unit/normalize.test.ts`, `tests/unit/parser.test.ts`, `tests/unit/csv.test.ts`: Vitest unit tests.

### 3. Key Decisions & Why (Plain Language)
- **Keep `lib/` 100% framework-free:** Putting zero React or browser APIs in `lib/` lets the engine run identically in Vitest, Node, or the browser, and guarantees fast, testable business logic.
- **Evaluate all 6 CIN segments independently:** Instead of stopping at the first regex failure, slicing a 21-character candidate into its 6 segments lets us report every fault on that line *and* power the Phase 3 interactive 6-segment inspector even on invalid CINs.
- **Separate `valid`, `warning`, `invalid` statuses from `duplicate` count:** A repeated valid CIN is still valid in format while also being flagged with `duplicateOfLine`, so `valid + warning + invalid` always equals total processed lines, and users can filter by "Duplicates" independently.
- **Match `45` state/RoC codes accurately:** The brief's list contains 45 distinct codes (30 single-code states/UTs + multi-code variants for Chhattisgarh, Odisha, Telangana, Uttarakhand, merged DNH/DD, Ladakh, and Pune/Coimbatore RoCs), all accepted cleanly.
- **Treat `""` or `,` (non-whitespace that becomes empty after punctuation removal) as an invalid line instead of skipping it silently:** True blank lines are skipped while preserving line numbers, whereas pasted empty quotes like `""` are surfaced so no real entry disappears silently.

### 4. Checks Run & Real Output
- **TypeScript strict check (`npm run typecheck`)**:
  ```
  > cin-llpin-checker@0.1.0 typecheck
  > tsc --noEmit
  (exit code 0, zero errors)
  ```
- **Vitest unit suite (`npm test`)**:
  ```
  RUN  v3.2.7 E:/cin checker

  ✓ tests/unit/csv.test.ts (2 tests) 9ms
  ✓ tests/unit/normalize.test.ts (5 tests) 12ms
  ✓ tests/unit/parser.test.ts (17 tests) 156ms

  Test Files  3 passed (3)
       Tests  24 passed (24)
    Start at  16:43:47
    Duration  1.22s
  ```

### 5. What You Should Test / Review by Hand
1. Review `lib/constants.ts` and `lib/parser.ts` error messages to confirm the wording feels crisp and natural for CAs, lawyers, and business owners.
2. Check whether `parseSingleLine` returning `faults` for `L72900MH2020PTC123456` (warning) vs `L72900XX2020PTC123456` (invalid + warning) matches how you want mixed warning+error lines classified.

### 6. Open Doubts
1. **Unverified legacy state codes (`UA`, `BH`, `MI`, `ME`, `MR`):** Currently rejected with a helpful hint pointing to the accepted MCA code (`UT`/`UR`/`UK`, `BR`, `MZ`, `ML`, `MH`). Easy to flip to accepted/warning if any real-world client list requires them.
2. **20- or 22-character near-CINs missing a character in the middle:** Right now, if a CIN has 20 chars because the 6-digit registration number has 5 digits, we explicitly say so; if a character was dropped in the middle (e.g., 1-letter state code), we currently report the length mismatch (`Found 20 characters; expected 21`) rather than guessing alignment.

---

## Phase 2: Design Plan & Wireframes (No UI Code)

### 1. What Was Built
- Authored the complete visual design system, color and typography tokens (`IBM Plex Sans` + `IBM Plex Mono`), `8px` spacing grid, `44px` minimum mobile tap-target rules, interactive 6-segment CIN inspector specification, responsive `1440px` table / `375px` stacked-card wireframes for all 6 states, and exact interface copy in `docs/design-plan.md`.
- Confirmed zero UI code was written during Phase 2.

### 2. Files Changed & What Each Does
- `docs/design-plan.md`: Design tokens, accessible contrast table, font scale, 6-segment CIN inspector interaction spec, desktop (`1440px`) and mobile (`375px`) wireframes across all 6 required states (Empty, All Wrong, Mixed, 1,000+ lines, 10,000+ lines, One Very Long Line), and exact UI copy inventory.
- `WORKLOG.md`: Appended the Phase 2 report.

### 3. Key Decisions & Why (Plain Language)
- **Paginate at 50 rows per page for 1,000+ lines instead of complex virtual scrolling:** Pagination keeps native browser `Ctrl+F`, keyboard Tab navigation, mobile scroll smoothness, and screen-reader announcements predictable without needing extra dependencies.
- **Restrained neutral cards with crisp badges for "all wrong" input:** Instead of turning every card bright red (which overwhelms first-time users), errors stay on crisp `#FFFFFF` surfaces with a `#B42318` badge, icon, and plain-language fault list.
- **Auto-select the first faulty/warning segment inside invalid CINs:** When a user expands a broken CIN, the 6-segment inspector immediately highlights where the error occurred so they don't have to guess which chip to tap first.
- **16px minimum input font size & 44px tap targets:** Prevents mobile Safari auto-zoom when tapping the textarea and ensures comfortable thumb interaction on phones.
- **Wrap + truncate long lines (> 48 chars) with a reveal toggle:** Prevents a single 500-character pasted row from breaking the table or causing horizontal scrolling on a 375px phone screen.

### 4. Checks Run & Real Output
- **Workspace & design document check** (`(Get-Content "docs/design-plan.md").Count; Get-ChildItem -Name`):
  ```
  343
  docs
  lib
  node_modules
  tests
  .gitignore
  package-lock.json
  package.json
  tsconfig.json
  vitest.config.ts
  WORKLOG.md
  ```
  Confirmed `docs/design-plan.md` is 343 lines and no UI/Next.js files exist yet.

### 5. What You Should Test / Review by Hand
1. Review `docs/design-plan.md` wireframes for `1440px` and `375px` across all 6 states.
2. Confirm the `50 rows per page` pagination choice and exact interface copy before moving on.

### 6. Open Doubts
1. **Default expansion on desktop mixed lists:** Expanding only the first problem row (or keeping all rows collapsed until clicked, with inline summary on the row) keeps the 1440px table compact; we'll inspect both at 1440px in Phase 3 screenshots and refine if needed.

---

## Phase 3: Core UI Implementation & Visual Verification

### 1. What Was Built
- Scaffolded Next.js `16.5.3` (App Router) with strict TypeScript, Tailwind CSS v4 (`@tailwindcss/postcss`), ESLint (`eslint-config-next`), and `next/font/google` (`IBM Plex Sans` and `IBM Plex Mono`).
- Built the complete Core UI connected directly to `lib/parseBatch` in the browser (no database, no API routes, no login, zero third-party UI or state libraries):
  - **First-screen workspace (`app/page.tsx`, `components/CheckerWorkspace.tsx`):** `filesure.in` header with `"Runs in your browser"` privacy pill, `<h1>CIN & LLPIN Checker</h1>`, one-line explanation, `16px` monospace textarea with instant auto-check on paste, `"Check identifiers"`, `"Try an example"`, `"Clear"`, and an Empty state (`"What you can paste"`) with one-click `"Load CIN example"` and `"Load LLPIN example"`.
  - **Summary & Disclaimer:** Displays Total, Valid, Warnings, Invalid, Duplicate counts, processing time (`ms`), over-10,000 limit notice, calm all-wrong guidance, and the format-only disclaimer right above results.
  - **Responsive Results (`components/ResultsTable.tsx`, `components/ResultsCards.tsx`):** Expandable ledger table on `768px`+ / `1440px` and stacked cards (`>= 44px` tap targets, zero horizontal scroll) on `375px` phones.
  - **Interactive 6-Segment CIN Inspector (`components/CinSegmentInspector.tsx`) & LLPIN Detail (`components/LlpinDetail.tsx`):** Hovering, focusing, or tapping any of the 6 CIN segments highlights its meaning or exact fault; LLPIN rows explicitly show `"Not part of an LLPIN"` for state, year, listing status, and NIC code.
- Captured browser screenshots at `375px`, `768px`, and `1440px`, visually identified 4 layout weaknesses, and fixed all 4 before re-verifying.

### 2. Files Changed & What Each Does
- `package.json`, `package-lock.json`, `tsconfig.json`: Added Next.js 16, React 19, Tailwind CSS v4, ESLint, and Playwright; updated TypeScript config for App Router (`jsx: "react-jsx"`, `@/*` path alias).
- `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`: Next.js, Tailwind PostCSS, and flat ESLint configurations.
- `app/layout.tsx`, `app/globals.css`, `app/page.tsx`: Loads `IBM Plex Sans` & `IBM Plex Mono`, enforces light theme (`#FFFFFF` background, `#14213D` ink), and renders the first-screen tool layout.
- `components/Icons.tsx`: Crisp inline SVG icons (zero emojis).
- `components/StatusBadge.tsx`: Accessible color + icon + label badges (`Valid`, `Warning`, `Invalid`, `Duplicate of line N`).
- `components/CinSegmentInspector.tsx`: Interactive 6-segment CIN breakdown with hover/focus/tap inspection, warning banner, and 6-card reference grid.
- `components/LlpinDetail.tsx`: LLPIN visual split and explicit `"Not part of an LLPIN"` fields.
- `components/ResultDetailPanel.tsx`: Shared detail view showing normalization changes, segment inspector / LLPIN detail / lookalike or fault list, suggested LLPIN fix (`AAA-1234`), and collapsible long-input preview.
- `components/ResultsTable.tsx` & `components/ResultsCards.tsx`: Desktop/tablet expandable table and mobile stacked cards.
- `components/CheckerWorkspace.tsx`: Client state connecting textarea, paste auto-check, examples, summary bar, and results views.

### 3. Key Decisions & Why (Plain Language)
- **What looked weak in initial screenshots & what we fixed:**
  1. *Wrapped 21-character CINs in `768px`/`1440px` table cells:* Added `min-w-[215px]` (`235px` on `lg`) and `whitespace-nowrap` for identifiers `<= 24` chars so standard CINs/LLPINs stay on a single scannable line while ultra-long strings still wrap safely.
  2. *Wrapped `"Duplicate of line 1"` pill at `768px`:* Added `min-w-[140px]` (`165px` on `lg`) to the Status column and `whitespace-nowrap` on status chips so badges never split mid-phrase.
  3. *Redundant warning text + cramped mobile Clear button at `375px`:* Balanced `"Try an example"` and `"Clear"` into a clean 2-column grid on mobile, auto-sized the textarea up to 10 rows so pasted examples aren't half-clipped, and hid the mobile card's quick summary once expanded so details aren't repeated.
- **No external state or UI libraries:** React state + `useMemo` around the pure `lib/parseBatch` engine keeps bundle size minimal and avoids unnecessary complexity.
- **CSS-responsive table vs cards (`hidden md:block` / `md:hidden`):** Prevents SSR hydration flicker between server HTML and client viewport width while preserving tailored layouts for phone and laptop.

### 4. Checks Run & Real Output
- **Typecheck (`npm run typecheck`)**:
  ```
  > tsc --noEmit (exit code 0, zero errors)
  ```
- **ESLint (`npm run lint`)**:
  ```
  > eslint . (exit code 0, zero errors, zero warnings)
  ```
- **Vitest (`npm test`)**:
  ```
  Test Files  3 passed (3)
       Tests  24 passed (24)
    Duration  2.25s
  ```
- **Production Build (`npm run build`)**:
  ```
  ▲ Next.js 16.5.3 (Turbopack)
  ✓ Compiled successfully in 3.4s
  ✓ Generating static pages using 3 workers (3/3) in 433ms
  Route (app): ○ / (Static)
  ```
- **Playwright Multi-Viewport Screenshot & Horizontal Overflow Check (`375px`, `768px`, `1440px`, Empty & Mixed)**:
  ```json
  {"viewport":"375","emptyOverflow":{"scrollWidth":375,"innerWidth":375},"mixedOverflow":{"scrollWidth":375,"innerWidth":375}}
  {"viewport":"768","emptyOverflow":{"scrollWidth":768,"innerWidth":768},"mixedOverflow":{"scrollWidth":768,"innerWidth":768}}
  {"viewport":"1440","emptyOverflow":{"scrollWidth":1440,"innerWidth":1440},"mixedOverflow":{"scrollWidth":1440,"innerWidth":1440}}
  ```
  Visually inspected all 6 rendered screenshots (`empty` and `mixed` at `375px`, `768px`, and `1440px`).

### 5. What You Should Test / Review by Hand
1. Run `npm run dev` and open `http://localhost:3000` on your laptop and phone (or DevTools device mode):
   - Verify pasting a list from Excel/WhatsApp triggers checking automatically without clicking `"Check identifiers"`.
   - Click/hover across the 6 segments of an expanded CIN (try both `L72900MH2020PTC123456` and `X1711ZXX19O3XYZ01978A`) and verify the readout updates clearly.
   - Verify `AAB-1234` displays `"Not part of an LLPIN"` for state, year, listing status, and NIC code.

### 6. Open Doubts
1. **Default expanded row choice:** Currently the workspace auto-expands the first CIN with a warning/error (or first CIN) so a first-time user sees the 6-segment breakdown immediately. Let me know if you prefer all rows collapsed by default or expanding the first row regardless of type.
2. **Duplicate DOM nodes for responsive table vs cards:** `ResultsTable` (`hidden md:block`) and `ResultsCards` (`md:hidden`) both remain mounted so SSR has zero flicker; in Phase 4 (when we add `50`-row pagination for 1,000+ lines), keeping each page at 50 items caps DOM size comfortably, and we'll ensure Playwright tests target visible elements cleanly.

---

## Phase 4: Edge States, Extras & Playwright E2E Verification

### 1. What Was Built
- Completed all 6 required UI states and every requested extra feature in `components/CheckerWorkspace.tsx` and supporting files:
  - **Clickable Summary Filters (`All`, `Valid`, `Warnings`, `Invalid`, `Duplicates`):** Filter counts act as accessible toggle buttons (`aria-pressed`), with an empty-filter fallback state (`"Show all N results"`).
  - **`"Show problems first"` Toggle:** Sorts `Invalid -> Warning -> Valid` while preserving original line numbers within each tier.
  - **50-Row Pagination (`components/PaginationBar.tsx`):** Keeps `1,000+` and `10,000`-line batches fast and responsive with `Previous`/`Next` navigation and item range counts.
  - **`.txt` / `.csv` Upload:** Reads files locally via `File.text()` (20 MB safety guard), auto-validates immediately, and reports filename + line count.
  - **`"Copy results"` (`lib/csv.ts` `resultsToClipboardText`):** Copies clean tab-separated summary rows to clipboard with `"Copied"` feedback.
  - **`"Download CSV"` (`lib/csv.ts` `resultsToCsv`):** Exports formula-safe CSV (escaping `=`, `+`, `-`, `@`, `\t`, `\r` with leading `'`) with UTF-8 BOM for Excel.
  - **Clear with Undo:** Saves cleared text + line count in an undo banner (`"Cleared N lines."` + `"Undo"`), restoring input and results in one click.
  - **O(1) Textarea Row Sizing:** Replaced full-input `split()` on every keystroke with a capped 10-line scanner (`getTextareaRows`) so typing or pasting 10,000+ lines stays responsive.
- Built and ran a 6-test Playwright end-to-end suite (`playwright.config.ts`, `tests/e2e/checker.spec.ts`) covering Empty, All Wrong, Mixed + Extras, One Very Long Line (375px mobile), `1,050`-line batch, and `10,050`-line batch with measured timings.

### 2. Files Changed & What Each Does
- `lib/csv.ts` & `lib/index.ts`: Added `resultsToClipboardText` for clean TSV clipboard export.
- `tests/unit/csv.test.ts`: Added unit test for `resultsToClipboardText`.
- `components/Icons.tsx`: Added `UploadIcon`, `CopyIcon`, `DownloadIcon`, `UndoIcon` SVGs.
- `components/PaginationBar.tsx`: Accessible pagination controls (`Previous` / `Next` with `>= 44px` tap targets).
- `components/CheckerWorkspace.tsx`: Added filter pills, `"Show problems first"` sorting, pagination, `.txt`/`.csv` upload, `"Copy results"`, `"Download CSV"`, Clear with Undo, and `getTextareaRows` optimization.
- `package.json` & `package-lock.json`: Added `@playwright/test` and `"test:e2e": "playwright test"`.
- `playwright.config.ts` & `tests/e2e/checker.spec.ts`: Playwright E2E configuration and 6 end-to-end tests.

### 3. Key Decisions & Why (Plain Language)
- **Export filtered results on Copy & CSV:** When a user filters down to `"Invalid"` or `"Warnings"`, copying or downloading exports what they filtered to, matching user expectations.
- **Prefix UTF-8 BOM (`\uFEFF`) on downloaded CSV:** Microsoft Excel on Windows mangles en-dashes (`–`) unless UTF-8 CSVs carry a BOM.
- **Stop newline counting at 10 lines for textarea auto-sizing:** Scanning only the first 10 newlines prevents O(N) string splitting on every keystroke when 10,000+ lines are loaded.
- **Test `10,050`-line input via file upload in Playwright:** Simulates real bulk usage while keeping E2E runtime fast (`2.5s`), because Playwright's `.fill()` simulates slow character/DOM serialization on 220 KB strings.

### 4. Checks Run & Real Output
- **Typecheck (`npm run typecheck`)**: `tsc --noEmit` exited with code `0`.
- **ESLint (`npm run lint`)**: `eslint .` exited with code `0` (0 errors, 0 warnings).
- **Vitest (`npm test`)**:
  ```
  Test Files  3 passed (3)
       Tests  25 passed (25)
    Duration  1.78s
  ```
- **Next.js Production Build (`npm run build`)**: Compiled cleanly and statically prerendered `/` (`exit code 0`).
- **Playwright E2E Suite (`npm run test:e2e`)**:
  ```
  Running 6 tests using 1 worker
    ok 1 State 1: Empty state shows what to paste and loads CIN and LLPIN examples in one click (2.6s)
    ok 2 State 2: All wrong or random text shows calm guidance without crashing (976ms)
    ok 3 State 3 & Extras: Mixed filters, Show problems first, 6-segment tap, upload, copy, and formula-safe CSV (2.1s)
    ok 4 State 6: One very long line wraps safely with no horizontal overflow on 375px mobile (949ms)
  [PERF 1,050 lines] UI: "Checked 1,050 lines in 7 ms", Wall E2E: 426 ms
    ok 5 State 4: 1,000+ lines stay responsive, paginate cleanly, and report timing (5.8s)
  [PERF 10,050 lines] UI: "Checked 10,000 lines in 39.4 ms", Wall E2E: 1756 ms
    ok 6 State 5: Over 10,000 lines processes first 10,000, explains limit, and reports timing (2.5s)

    6 passed (22.5s)
  ```

### 5. What You Should Test / Review by Hand
1. Upload a real `.csv` or `.txt` export from MCA/Excel using `"Upload .txt / .csv"`.
2. Toggle `"Warnings"`, `"Invalid"`, `"Duplicates"`, and `"Show problems first"`, then click `"Download CSV"` and open it in Excel/Sheets (including a test row starting with `=1+1` to confirm it renders as text `'=1+1` and never executes).
3. Click `"Clear"` and `"Undo"` to confirm your full batch restores immediately.

### 6. Open Doubts
1. **Multi-column CSV uploads:** Currently `.csv` upload feeds each line into the line-by-line normalizer (ideal for 1-column CSV exports, which strip quotes and trailing commas). If a user uploads a multi-column CSV (`Company Name,CIN`), the entire row is treated as one identifier and flagged invalid. Adding a column extractor wasn't in the brief ("one per line"), so keeping 1-line-per-entry avoids guessing which column is the ID.

---

## Phase 5: Quality, Accessibility & Lighthouse Audit

### 1. What Was Built
- Polished keyboard navigation, visible focus rings (`focus-visible:ring-2 focus-visible:ring-[#1D4ED8]`), screen-reader semantics, color contrast, reduced-motion support, page metadata, and mobile performance:
  - **Landmark & Hidden Input Fix:** Separated `<header>` and `<main id="main-content">` cleanly in `app/page.tsx`, and changed the hidden file `<input>` in `components/CheckerWorkspace.tsx` from `sr-only` to `hidden` + `tabIndex={-1}` + `aria-hidden="true"` so keyboard users don't hit an invisible Tab stop before the `"Upload .txt / .csv"` button.
  - **ARIA & Screen-Reader Clarity:** Added explicit `aria-label` descriptions to each 6-segment CIN button (including invalid/warning state), `aria-live="polite"` on the segment readout panel and timing summary, and `<caption className="sr-only">` to the desktop results table.
  - **Reduced Motion:** Added `@media (prefers-reduced-motion: reduce)` in `app/globals.css` disabling transitions/animations cleanly.
  - **Metadata & Favicon:** Added `app/icon.svg` (zero `/favicon.ico` 404 errors) and expanded Open Graph, `robots`, `keywords`, and `Viewport` exports in `app/layout.tsx`.
  - **Initial Load Optimization:** Extracted `components/ResultsSection.tsx` and loaded it via `next/dynamic` (`ssr: false`) so initial mobile hydration stays lean (raising Lighthouse mobile Performance from 88 to **92**).
- Added a keyboard + reduced-motion Playwright test (`Phase 5 Quality`) and ran a real Lighthouse mobile audit against the production build.

### 2. Files Changed & What Each Does
- `app/icon.svg`: Vector favicon matching `#14213D` ink.
- `app/layout.tsx`: Full SEO/OpenGraph metadata and `Viewport` configuration.
- `app/globals.css`: Added `prefers-reduced-motion: reduce` rule.
- `app/page.tsx`: Clean `<header>` + `<main id="main-content">` landmark separation.
- `components/ResultsSection.tsx` & `components/CheckerWorkspace.tsx`: Code-split results section for lean first-load hydration and removed invisible file-input Tab stop.
- `components/CinSegmentInspector.tsx`, `components/ResultsTable.tsx`, `components/ResultsCards.tsx`, `components/PaginationBar.tsx`: Refined `focus-visible` rings, `aria-label`s, `aria-live` readout, and table `<caption>`.
- `tests/e2e/checker.spec.ts`: Added keyboard Tab + reduced-motion E2E test.

### 3. Key Decisions & Why (Plain Language)
- **Use `hidden` + `tabIndex={-1}` on `<input type="file">`:** Because a custom styled `"Upload .txt / .csv"` button already handles clicks and keyboard activation, leaving the native `<input>` in the Tab order created a confusing invisible focus stop.
- **Lazy-load `ResultsSection` via `next/dynamic`:** First-time visitors always land on the empty input screen; splitting out the results table/cards/CSV export chunk lowered mobile Total Blocking Time from `356 ms` to `230 ms` and pushed Lighthouse mobile Performance from `88` to `92`.
- **Keep `focus-visible` rings instead of `focus` rings on buttons:** Mouse/touch taps don't leave persistent blue boxes on buttons, while keyboard `Tab` users get high-contrast focus outlines everywhere.

### 4. Checks Run & Real Output
- **Typecheck (`npm run typecheck`)**: `tsc --noEmit` exited with code `0`.
- **ESLint (`npm run lint`)**: `eslint .` exited with code `0` (0 errors, 0 warnings).
- **Vitest (`npm test`)**: `Test Files 3 passed (3) | Tests 25 passed (25)` in `1.81s`.
- **Next.js Production Build (`npm run build`)**: Compiled cleanly and prerendered `/`, `/_not-found`, `/icon.svg`.
- **Playwright E2E Suite (`npm run test:e2e`)**: `7 passed (46.3s)` (including keyboard Tab + reduced-motion test; `[PERF 1,050 lines] UI: "Checked 1,050 lines in 10.6 ms"`, `[PERF 10,050 lines] UI: "Checked 10,000 lines in 71.9 ms"`).
- **Lighthouse Mobile Audit** (`lighthouse http://127.0.0.1:3109 --only-categories=performance,accessibility,best-practices,seo` against production `next start`):
  ```json
  {"performance":92,"accessibility":100,"bestPractices":100,"seo":100}
  ```
  Key mobile metrics: `TBT: 230 ms`, `LCP: 2.7 s`, `CLS: 0`.

### 5. What You Should Test / Review by Hand
1. Navigate the whole page using only `Tab`, `Shift+Tab`, `Enter`, and `Space` — confirm every interactive element has a clear blue focus ring and zero invisible stops.
2. Enable "Reduce motion" in OS settings and confirm chevron/button transitions disable cleanly.

### 6. Open Doubts
1. **Desktop vs. live Vercel CDN LCP:** Local Windows `next start` served fonts/assets over loopback with Lighthouse's simulated mobile 4x throttling (`LCP 2.7 s`, Performance `92`); once deployed on Vercel's edge CDN with HTTP/2 & Brotli, real-world mobile LCP should improve further.

---

## Phase 6: Final Verification, Documentation & Deployment Guide

### 1. What Was Built
- Wrote comprehensive project documentation in `README.md` covering CIN (21-character 6-segment breakdown, all 12 company types including `FLC` disagreement and `GAP`/`GAT`, all 45 state/RoC codes), LLPIN (`AAA-1234` and non-encoded fields), normalization/lookalike/CSV-safety features, MCA & government sources, explicit limitations, local setup/test commands, and a live URL placeholder.
- Ran the complete post-edit verification suite (`lint`, `typecheck`, `test`, `build`, `test:e2e`) and prepared step-by-step GitHub + Vercel deployment instructions.

### 2. Files Changed & What Each Does
- `README.md`: Complete developer and user documentation (formats, sources, limitations, local commands, and live deployment URL slot).
- `WORKLOG.md`: Appended the Phase 6 report.

### 3. Key Decisions & Why (Plain Language)
- **Keep the Live Link marked as pending until your Vercel import:** Rather than inventing a URL, `README.md` includes a clearly marked slot to update with your live Vercel or `filesure.in` URL right after deployment.
- **Zero server environment variables or build secrets needed:** Because the entire tool runs statically in the browser, Vercel deploys it with default Next.js settings and zero extra configuration.

### 4. Checks Run & Real Output
- **ESLint (`npm run lint`)**: `eslint .` exited with code `0` (0 errors, 0 warnings).
- **Typecheck (`npm run typecheck`)**: `tsc --noEmit` exited with code `0`.
- **Vitest Unit Tests (`npm test`)**: `Test Files 3 passed (3) | Tests 25 passed (25)` in `5.12s`.
- **Next.js Production Build (`npm run build`)**: Compiled in `3.0s`, statically prerendered `/`, `/_not-found`, and `/icon.svg` (`exit code 0`).
- **Playwright E2E (`npm run test:e2e`)**: `7 passed (40.5s)` (`[PERF 1,050 lines] UI: "Checked 1,050 lines in 7.1 ms"`, `[PERF 10,050 lines] UI: "Checked 10,000 lines in 44.8 ms"`).

### 5. What You Should Test / Review by Hand
1. Follow the step-by-step GitHub + Vercel deployment guide provided in this phase to publish the app and update the **Live Link** in `README.md`.
2. Open the live Vercel URL on both a **laptop** and a **phone** over cellular/Wi-Fi and verify:
   - Paste a mixed list from Excel/WhatsApp (auto-checks on paste), inspect all 6 segments of a CIN by tapping/hovering, check `AAB-1234` (`"Not part of an LLPIN"`), filter by `"Warnings"`/`"Invalid"`, toggle `"Show problems first"`, upload a `.txt`/`.csv`, test `"Copy results"` and `"Download CSV"` (with a `=1+1` row), and verify zero horizontal scrolling on your phone.

### 6. Open Doubts
1. **Live production URL test:** Cannot be executed from this workspace until you push the repository to your GitHub account and import it into Vercel.
