# CIN & LLPIN Checker (`filesure.in`)

A fast, zero-backend browser tool for Chartered Accountants, Company Secretaries, lawyers, and business owners to validate batches of Indian **Corporate Identification Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)** and decode every segment in plain language.

**Privacy guarantee:** All parsing, validation, and CSV generation run 100% inside your browser. There are no API routes, no databases, and no login — pasted data never leaves your device.

---

## Live Link

- **Production URL:** *Pending Vercel import — once deployed, replace this line with your live Vercel or `filesure.in` URL (e.g. `https://cin-llpin-checker.vercel.app`).*

---

## Supported Formats

### 1. CIN (Corporate Identification Number — 21 Characters)
Example: `L17110MH1973PLC019786`

| Positions | Length | Segment | Rule |
| :--- | :--- | :--- | :--- |
| `1` | 1 | Listing status | `L` (Listed) or `U` (Unlisted) |
| `2–6` | 5 | Industry (NIC) code | 5 digits (`00000`–`99999`). Unknown numeric codes are accepted so older NIC revisions are not falsely rejected. |
| `7–8` | 2 | State or RoC code | 45 verified codes, including multi-code variants for Odisha (`OD`/`OR`), Telangana (`TS`/`TG`), Chhattisgarh (`CT`/`CG`), Uttarakhand (`UT`/`UR`/`UK`), merged DNH & DD (`DD`/`DN`), Ladakh (`LA`/`LH`), and Pune/Coimbatore RoCs (`PN`/`TZ`). |
| `9–12` | 4 | Year of incorporation | `1850` to the current calendar year. |
| `13–15` | 3 | Company type | `PLC`, `PTC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `FLC`, `GAP`, `GAT`, `ULL`, `ULT`. |
| `16–21` | 6 | Registration number | 6 sequential digits allotted by the Registrar of Companies (RoC). |

#### Company Type Notes
- **`FLC` (source disagreement documented):** Majority compliance portals define `FLC` as *Financial Lease Company (Public Limited)*, while some secondary registries cite it as *Public Subsidiary of a Foreign Company*. Both interpretations are surfaced transparently in the inspector.
- **`GAP` / `GAT`:** *General Association — Public / Private (Company Limited by Guarantee)*.
- **Warning rule:** `L` (Listed) paired with `PTC` (Private Limited) or `OPC` (One Person Company) triggers a **warning**, not an error, because private companies cannot list equity shares (though rare debt-listed `PTC`s exist).

### 2. LLPIN (Limited Liability Partnership Identification Number — 8 Characters)
Example: `AAB-1234`

- Format: 3 uppercase letters, a mandatory hyphen (`-`), and 4 digits (`AAA-1234`).
- An LLPIN **does not** encode state, incorporation year, listing status, or NIC industry code; those fields are always shown as `"Not part of an LLPIN"`.
- Missing hyphen (`AAA1234`) is flagged as invalid with the suggested correction (`AAA-1234`).

### 3. Helpful Extras & Diagnostics
- **Automatic cleanup:** Trims spaces, strips invisible Unicode characters (`\uFEFF`, `\u200B`, etc.), removes list numbering (`1. `, `2) `, `- `, `• `), strips Excel quotes and trailing commas/semicolons, uppercases, and explains what was cleaned.
- **Multi-fault + OCR hints:** Reports *every* fault on a line with exact character positions and likely OCR confusions (e.g., `O` -> `0`, `I`/`L` -> `1`, `Z` -> `2`).
- **Lookalike detection:** Recognizes **PAN** (10 chars), **GSTIN** (15 chars), and **FCRN** (`F04662` / `F-0123456`) instead of showing a generic invalid message.
- **Duplicates:** Flags repeated normalized IDs with the original line number of their first occurrence.
- **File upload & safe exports:** Upload `.txt` or `.csv`, copy tab-separated results, or download formula-safe CSV (values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are escaped with a leading `'`).
- **Clear with Undo:** Clears safely with one-click Undo.

---

## Sources

Full source citations, confidence levels, disagreements, and 30 test cases are recorded in [`docs/format-research.md`](docs/format-research.md):
- Ministry of Corporate Affairs (`mca.gov.in`) — Companies Act, 2013 Section 12, LLP Act, 2008, SPICe+ / FiLLiP / e-Form FC-1 documentation
- DPIIT (`dpiit.gov.in`), MoSPI (`mospi.gov.in` NIC-2008), `ddvat.gov.in`, `pib.gov.in`, `data.gov.in` MCA schema
- Indian compliance references (TaxGuru, Razorpay, Quicko, FalconEbiz, IncorpX, FundRaksha) and MCA-derived registries

---

## Limitations

1. **Format check only:** A `"Valid"` result means the identifier matches MCA formatting rules. It does **not** query `mca.gov.in` and cannot verify whether a company or LLP exists or is active.
2. **Batch limit:** Processes the first **10,000 non-blank lines** and displays an explicit count of any skipped lines above 10,000.
3. **One identifier per line:** `.csv` uploads process each line as one entry (cleaning quotes/commas), rather than parsing multi-column CSV tables.
4. **Legacy alias codes:** Unverified tax/VAT abbreviations such as `UA`, `BH`, `MI`, `ME`, `MR` are flagged as invalid with a hint pointing to the accepted MCA code (`UT`/`UR`/`UK`, `BR`, `MZ`, `ML`, `MH`).

---

## Running Locally

### Prerequisites
- Node.js `>= 20` (tested on `v22.15.0`)
- npm `>= 10` (or pnpm)
- Microsoft Edge or Chromium (for Playwright E2E tests)

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server (http://localhost:3000)
npm run dev

# 3. TypeScript strict check
npm run typecheck

# 4. ESLint
npm run lint

# 5. Unit tests (Vitest)
npm test

# 6. Production build
npm run build

# 7. End-to-end browser tests (Playwright, builds/serves production bundle)
npm run test:e2e
```

