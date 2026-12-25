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
