# Design Plan & Wireframes — CIN & LLPIN Checker (`filesure.in`)

**Phase:** 2 — Design Tokens, Type Scale, Wireframes (375px & 1440px), & Exact Interface Copy  
**Constraint:** Light theme only; no gradients, no glassmorphism, no emoji icons, no decorative animation, no unapproved UI/state libraries.

---

## 1. Visual Direction & Audience Fit

Built for Indian Chartered Accountants (CAs), Company Secretaries (CSs), corporate lawyers, credit/KYB analysts, and business owners pasting identifiers from Excel, MCA PDFs, or WhatsApp on laptops and phones.

- **Character:** Calm, crisp, tabular, ledger-inspired utility — like a trustworthy financial filing instrument.
- **First screen:** Directly opens into the working tool (short heading, 1-line explanation, local-processing assurance, input textarea, and "Try an example"). Zero hero illustrations or marketing fluff.

---

## 2. Design Tokens

### 2.1 Color Palette (Exact Spec + Accessible Contrast Tints)

| Token | Hex | Usage | Contrast on `#FFFFFF` |
| :--- | :--- | :--- | :--- |
| `--bg-page` | `#FFFFFF` | Primary page canvas, input & table background | — |
| `--bg-subtle` | `#F8FAFC` | Table header, expanded row well, empty-state sample box | — |
| `--bg-muted` | `#F1F5F9` | Inactive filter pills, segment code pill hover well | — |
| `--ink-primary` | `#14213D` | Headings, body copy, identifier monospace text, primary labels | `15.4:1` (AAA) |
| `--ink-secondary` | `#475569` | Helper text, column headers, position labels, metadata | `7.5:1` (AAA) |
| `--border-default` | `#D9DEE8` | Inputs, table hairlines, cards, divider lines | — |
| `--border-strong` | `#94A3B8` | Input focus border ring outer, active neutral pill | — |
| `--action-primary` | `#1D4ED8` | Primary CTA ("Check identifiers"), links, selected segment underline | `6.7:1` (AA+) |
| `--action-hover` | `#1E40AF` | Primary CTA hover/active state | `8.7:1` (AAA) |
| `--valid-ink` | `#166534` | Valid badge text & icon | `7.1:1` (AAA) |
| `--valid-bg` | `#F0FDF4` | Valid badge fill | — |
| `--valid-border` | `#BBF7D0` | Valid badge & valid segment outline | — |
| `--warning-ink` | `#92400E` | Warning badge text, `L`+`PTC`/`OPC` warning icon & label | `7.0:1` (AAA) |
| `--warning-bg` | `#FFFBEB` | Warning badge & warning banner fill | — |
| `--warning-border` | `#FDE68A` | Warning badge & warning segment outline | — |
| `--error-ink` | `#B42318` | Error badge text, fault segment text & pinpoint message | `6.4:1` (AA+) |
| `--error-bg` | `#FEF2F2` | Error badge fill & error segment pill fill | — |
| `--error-border` | `#FECACA` | Error badge & faulty segment border | — |

> **Redundancy Rule:** Every status badge (`Valid`, `Warning`, `Invalid`, `Duplicate`) pairs **color + crisp inline SVG icon (14–16px) + explicit text label**. Never color alone.

### 2.2 Typography Scale (`next/font/google`)

- **Text Font:** `IBM Plex Sans` (weights `400`, `500`, `600`)
- **Monospace Font:** `IBM Plex Mono` (weights `400`, `500`, `600`) — used for all CINs, LLPINs, raw tokens, line numbers, and segmented code blocks (`font-variant-numeric: tabular-nums`).

| Token | Size / Line-Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| `--text-h1` | `24px / 32px` (mobile) · `28px / 36px` (desktop) | `600` | Page title ("CIN & LLPIN Checker") |
| `--text-lead` | `15px / 22px` | `400` | One-line subtitle below H1 |
| `--text-body` | `15px / 22px` | `400` | Explanations, decoded meanings, fault descriptions |
| `--text-input` | `16px / 24px` | `400` (Mono) | Textarea input (16px minimum prevents iOS auto-zoom) |
| `--text-code` | `14px / 20px` (mobile) · `15px / 22px` (desktop) | `500` (Mono) | CIN/LLPIN values inside results & segment blocks |
| `--text-label` | `13px / 18px` | `500` | Table headers, filter labels, form hints, button labels |
| `--text-caption` | `12px / 16px` | `500` | Segment position indices (`Pos 1`, `Pos 2–6`), disclaimers |

### 2.3 Spacing Scale (8px Grid) & Layout Geometry

- **Grid unit:** `8px` (`4px` micro-gap inside icon+label badges only).
- **Max container width:** `1120px`, centered, `16px` horizontal padding on mobile (`375px`), `24px` on tablet (`768px`), `32px` on desktop (`1440px`).
- **Vertical rhythm:**
  - Header to Input Card: `24px`
  - Input area to Summary & Filters bar: `32px`
  - Summary bar to Results list/table: `24px`
  - Card/Row internal padding: `16px`
- **Tap targets:** Minimum `44px × 44px` interactive target height on all buttons, filter pills, segment tiles (on mobile), expand toggles, and pagination controls.
- **Border radius:** `6px` for buttons, badges, and segment chips; `8px` for textarea and containers. Crisp `1px solid #D9DEE8` hairlines instead of heavy drop shadows.

---

## 3. Signature Element: Interactive 6-Segment CIN Inspector

Every CIN row (and the expanded detail panel on desktop / card detail on mobile) renders the 21-character identifier split into its 6 structural blocks:

```text
[ L ]  [ 17110 ]  [ MH ]  [ 1973 ]  [ PLC ]  [ 019786 ]
Pos 1   Pos 2-6   Pos 7-8  Pos 9-12  Pos 13-15  Pos 16-21
```

### Interaction & Visual Behavior
1. **Color + Border Coding per Segment:**
   - Valid segment: `#14213D` ink on `#FFFFFF`, border `1px solid #D9DEE8`, bottom indicator bar `2px solid #166534` when active.
   - Warning segment (`L` or `PTC`/`OPC` when `L`+`PTC`/`OPC`): `#92400E` ink on `#FFFBEB`, border `1px solid #FDE68A`.
   - Faulty segment: `#B42318` ink on `#FEF2F2`, border `1.5px solid #B42318`, small exclamation icon inline.
2. **Hover / Focus / Tap:**
   - Hovering (desktop) or tapping/focusing (mobile/keyboard) any segment highlights that segment button (`aria-pressed="true"`, blue focus/active ring `#1D4ED8`) and displays a dedicated **Inspector Readout Panel** directly beneath the 6 segments showing:
     - Segment Name & Positions (e.g., `Year of incorporation (Positions 9–12)`)
     - Value (`1973` or `19O3`)
     - Plain-language decoded meaning (or exact fault + OCR hint if invalid, or `FLC` dual-source note when applicable).
   - Default active segment when opening a CIN: if the CIN has faults or warnings, auto-select the **first faulty/warning segment** so the problem is pinpointed immediately; otherwise auto-select Segment 1 (or show all 6 in a compact key-value grid below on expand).
3. **LLPIN Display (No Guessing):**
   - LLPIN rows show `[ AAB ] - [ 1234 ]` (`3-letter prefix` + `hyphen` + `4-digit sequence`), and explicitly render the 4 non-encoded CIN attributes (`Listing status`, `Industry (NIC) code`, `State or RoC`, `Year of incorporation`) with the exact text: **`Not part of an LLPIN`**.

---

## 4. Wireframes (1440px Desktop & 375px Mobile Across All 6 States)

### State 1: Empty State (First Screen)

#### Desktop (`1440px`)
```text
+----------------------------------------------------------------------------------+
| filesure.in · Format Utility                               [Runs in your browser] |
|                                                                                  |
| CIN & LLPIN Checker                                                              |
| Paste company CINs or LLPINs (one per line) to check format and decode meanings. |
|                                                                                  |
| +------------------------------------------------------------------------------+ |
| | Paste CINs or LLPINs, one per line...                                        | |
| |                                                                              | |
| | Example:                                                                     | |
| | L17110MH1973PLC019786                                                        | |
| | AAB-1234                                                                     | |
| +------------------------------------------------------------------------------+ |
| [ Check identifiers ]   [ Try an example ]   [ Upload .txt / .csv ]              |
| Checks automatically when you paste. Pasted data never leaves your device.       |
|                                                                                  |
| +------------------------------------------------------------------------------+ |
| | What you can paste                                                           | |
| |                                                                              | |
| |  CIN (21 characters)                  LLPIN (8 characters)                   | |
| |  [L17110MH1973PLC019786] [Load CIN]   [AAB-1234] [Load LLPIN]                | |
| |  Listing, NIC, State/RoC, Year,       3 letters, hyphen, 4 digits.           | |
| |  Company Type, Registration No.       State, year & listing are not encoded. | |
| |                                                                              | |
| |  Also handles Excel quotes, trailing commas, and numbered lists (1. ...).    | |
| +------------------------------------------------------------------------------+ |
+----------------------------------------------------------------------------------+
```

#### Mobile (`375px`)
```text
+----------------------------------+
| filesure.in · Runs locally       |
|                                  |
| CIN & LLPIN Checker              |
| Paste CINs or LLPINs (one per    |
| line) to check & decode them.    |
|                                  |
| +------------------------------+ |
| | Paste CINs or LLPINs, one    | |
| | per line...                  | |
| |                              | |
| +------------------------------+ |
| [     Check identifiers      ]   |  <- 44px+ full-width primary
| [ Try an example ] [ Upload ]    |  <- 44px+ secondary row
| Data stays on your device.       |
|                                  |
| +------------------------------+ |
| | What you can paste           | |
| | CIN: L17110MH1973PLC019786   | |
| | [ Load CIN example ]         | |
| | LLPIN: AAB-1234              | |
| | [ Load LLPIN example ]       | |
| +------------------------------+ |
+----------------------------------+
```

---

### State 2: All Wrong or Random Text (Calm Guidance, No Wall of Red)

- **Design rule:** Keep card/table row backgrounds `#FFFFFF` (not flooded red). Use a restrained `12px × 20px` `#B42318` status pill + calm neutral borders (`#D9DEE8`) + one helpful top summary note explaining what went wrong.

#### Desktop (`1440px`)
```text
| [Total: 3]  [Valid: 0]  [Warnings: 0]  [Invalid: 3]  [Duplicates: 0]             |
|                                                                                  |
| +------------------------------------------------------------------------------+ |
| | (i) None of the 3 lines matched a valid CIN (21 chars) or LLPIN (AAA-1234).  | |
| |     Check for missing hyphens, PAN/GSTIN mix-ups, or extra spaces.           | |
| +------------------------------------------------------------------------------+ |
|                                                                                  |
| Line | Identifier        | Type    | Status      | Details                       |
|------+-------------------+---------+-------------+-------------------------------|
| 1    | AABCF1234D        | Unknown | (!) Invalid | Looks like a PAN (10 chars)   |
| 2    | AAB1234           | LLPIN   | (!) Invalid | Missing hyphen -> AAB-1234    |
| 3    | HELLO WORLD       | Unknown | (!) Invalid | Found 11 chars; expected 21/8 |
```

#### Mobile (`375px`)
```text
| [All 3] [Invalid 3] [Valid 0]    |
|                                  |
| +------------------------------+ |
| | (i) No valid CIN or LLPIN    | |
| |     found in these 3 lines.  | |
| +------------------------------+ |
| +------------------------------+ |
| | Line 1 · (!) Invalid         | |
| | AABCF1234D                   | |
| | Looks like a PAN (10-char    | |
| | tax ID), not a CIN or LLPIN. | |
| +------------------------------+ |
| +------------------------------+ |
| | Line 2 · (!) Invalid         | |
| | AAB1234                      | |
| | Missing hyphen in LLPIN.     | |
| | Suggested: AAB-1234          | |
| +------------------------------+ |
```

---

### State 3: Mixed Results (Interactive Filters + "Show Problems First" + Expanded CIN Inspector)

#### Desktop (`1440px`)
```text
| Summary & Filters (click a count to filter)                                      |
| [All (6)] [Valid (3)] [Warnings (1)] [Invalid (2)] [Duplicates (1)]              |
| [x] Show problems first          [ Copy results ]  [ Download CSV ]  [ Clear ]   |
|                                                                                  |
| (i) "Valid" confirms format only. It does not verify MCA company existence.      |
|                                                                                  |
| Line | Identifier             | Type  | Status        | Key Decoded / Issue      |
|------+------------------------+-------+---------------+--------------------------|
| 4  v | X1711ZXX19O3XYZ01978A  | CIN   | (!) Invalid   | 6 segment faults found   |
| +------------------------------------------------------------------------------+ |
| | Cleared input note: Trimmed spaces, converted to uppercase                   | |
| |                                                                              | |
| | [X!] [1711Z!] [XX!] [19O3!] [XYZ!] [01978A!]   <- tap/hover any segment      | |
| |  1     2-6     7-8    9-12   13-15   16-21                                   | |
| |                                                                              | |
| | Selected: Year of incorporation (Positions 9–12) -> "19O3"                   | |
| | Faults on this line (6):                                                     | |
| | - Position 1 should be L or U, found X.                                      | |
| | - Characters 2-6 should be 5 digits, found 1711Z. The letter Z may be a 2.   | |
| | - Characters 7-8 should be a recognized state/RoC code, found XX.            | |
| | - Characters 9-12 should be a year, found 19O3. The letter O may be a zero.  | |
| | - Characters 13-15 should be a recognized company type, found XYZ.           | |
| | - Characters 16-21 should be 6 digits, found 01978A.                         | |
| +------------------------------------------------------------------------------+ |
| 3  > | L72900MH2020PTC123456  | CIN   | /!\ Warning   | Listed (L) with PTC      |
| 1  > | L17110MH1973PLC019786  | CIN   | (v) Valid     | Maharashtra · 1973 · PLC |
| 2  > | AAB-1234               | LLPIN | (v) Valid     | LLP · No state/year/list |
| 5  > | L17110MH1973PLC019786  | CIN   | (v) Valid [Duplicate of line 1]          |
```

#### Mobile (`375px`)
```text
| [All 6] [Valid 3] [Warn 1]       |
| [Invalid 2] [Duplicates 1]       |
| [x] Show problems first          |
| [ Copy ] [ CSV ] [ Clear ]       |
|                                  |
| Format check only — does not     |
| verify MCA company existence.    |
|                                  |
| +------------------------------+ |
| | Line 4 · CIN · (!) Invalid   | |
| | X1711ZXX19O3XYZ01978A        | |
| |                              | |
| | Tap a segment to inspect:    | |
| | [X!] [1711Z!] [XX!]          | |
| | [19O3!] [XYZ!] [01978A!]     | |
| |                              | |
| | (!) Characters 9-12 should   | |
| | be a year, found 19O3...     | |
| | [ Show all 6 faults ]        | |
| +------------------------------+ |
```

---

### State 4: Very Long Input (`1,000+` lines)

- **Pagination:** Render `50` items per page (with `Previous`, numbered/status indicator `Page 1 of 25`, `Next`, and an option or indicator `Showing 1–50 of 1,240 checked lines`).
- **Why pagination over complex virtual scrolling:** Native DOM layout with 50 rows has zero jitter on mobile Safari, preserves `Ctrl+F` on the visible slice, keeps keyboard `Tab` order predictable, and stays accessible to screen readers.

```text
| Checked 1,240 identifiers in 14 ms · Showing 1–50 of 1,240 (Page 1 of 25)        |
| [All (1,240)] [Valid (1,190)] [Warnings (12)] [Invalid (38)] [Duplicates (45)]    |
| ...                                                                              |
| [ <- Previous ]   Page 1 of 25   [ Next -> ]                                     |
```

---

### State 5: Over `10,000` Lines (Explicit Limit Notice)

- **Notice banner** positioned right above the summary pills:

```text
+----------------------------------------------------------------------------------+
| /!\ Line limit reached: You pasted 10,420 non-blank lines.                       |
|     Checked the first 10,000 lines; 420 lines after line 10,000 were skipped.    |
|     Split larger batches into multiple files to check the remaining lines.       |
+----------------------------------------------------------------------------------+
```

- On `375px`, the banner wraps cleanly inside full width with `16px` padding and left `#92400E` border accent.

---

### State 6: One Very Long Line (e.g., 500+ character pasted paragraph/CSV row)

- **Prevention of layout breakage:**
  - `min-w-0` on flex/grid containers, `overflow-wrap: anywhere` / `break-all` on monospace identifier display.
  - Long values (> 48 chars) collapse cleanly to the first 48 characters with an inline `[ Show full text (342 chars) ]` toggle button (`44px` tap target on mobile) inside the row/card, ensuring zero horizontal scrollbar on `375px` and `1440px`.

```text
Mobile (375px):
+----------------------------------+
| Line 1 · Unknown · (!) Invalid   |
| U62013MH2023PTC411571EXTRA...    |
| [ Show full input (342 chars) ]  |
| Found 342 characters; expected   |
| 21 characters for a CIN or 8     |
| characters (AAA-1234) for LLPIN. |
+----------------------------------+
```

---

## 5. Exact Interface Copy Inventory

| Element | Exact Copy |
| :--- | :--- |
| **Brand tag** | `filesure.in` |
| **Privacy pill** | `Runs in your browser` |
| **Page `<h1>`** | `CIN & LLPIN Checker` |
| **Subtitle** | `Paste company CINs or LLPINs, one per line, to validate format and decode every segment.` |
| **Textarea label (sr/visible)** | `Identifiers (one per line)` |
| **Textarea placeholder** | `Paste CINs or LLPINs, one per line (e.g. L17110MH1973PLC019786 or AAB-1234)` |
| **Primary CTA** | `Check identifiers` |
| **Example CTA** | `Try an example` |
| **Upload button** | `Upload .txt or .csv` |
| **Clear button** | `Clear` |
| **Undo banner after Clear** | `Cleared 6 lines.` + button `Undo` |
| **Auto-check & Privacy microcopy** | `Checks automatically when you paste. Pasted data never leaves your device.` |
| **Format-only disclaimer** | `Valid means the format matches MCA rules. It does not verify that the company or LLP exists in the MCA registry.` |
| **Empty state heading** | `What you can paste` |
| **Empty CIN example button** | `Load CIN example` |
| **Empty LLPIN example button** | `Load LLPIN example` |
| **Show problems first toggle** | `Show problems first` |
| **Copy action** | `Copy results` -> feedback `Copied` |
| **CSV action** | `Download CSV` |
| **LLPIN non-encoded fields** | `Not part of an LLPIN` |
| **All-invalid calm notice** | `None of the N lines matched a valid CIN (21 characters) or LLPIN (AAA-1234). Review the hints below to fix common issues.` |
| **Over-10,000 banner** | `Line limit reached: Checked the first 10,000 of {nonBlankLines} non-blank lines. {skippedOverLimit} lines were not checked.` |
| **Normalization prefix** | `Cleaned input:` |
