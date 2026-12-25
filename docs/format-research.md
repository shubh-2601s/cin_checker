# CIN & LLPIN Format Research and Verification Specification

**Phase:** 0 — Domain Research & Test Specification  
**Target Product:** `filesure.in` CIN & LLPIN Checker  
**Date:** 2026-12-25  

---

## 1. Research Methodology & Source Inventory

This specification verifies the rules for Indian **Corporate Identification Numbers (CIN)**, **Limited Liability Partnership Identification Numbers (LLPIN)**, and related corporate/tax lookalike identifiers against official Indian government materials and established corporate compliance references.

### Primary & Official Government Sources
1. **Ministry of Corporate Affairs (`mca.gov.in`)** — Section 12 of the Companies Act, 2013 (mandatory CIN display), Master Data / Find CIN services, LLP Act, 2008, e-Form FC-1 (FCRN), SPICe+ / FiLLiP incorporation forms.
   - *Important research note:* `mca.gov.in` documents the 21-character, 6-segment CIN structure, `AAA-1234` LLPIN structure, and `F` + 5-digit FCRN usage, but does **not** publish a single canonical HTML page enumerating every legacy 3-letter company-type code or every historical RoC sub-code (`PN`, `TZ`, `LH`). Complete code tables come from cross-referencing MCA-derived registry datasets (`data.gov.in` / ZaubaCorp / InstaFinancials) and Indian compliance portals.
2. **DPIIT (`dpiit.gov.in`)** — Public registry tables listing verified Foreign Company Registration Numbers (e.g., `F06314`, `F06509`, `F06655`, `F02869`).
3. **MoSPI (`mospi.gov.in` / NIC-2008)** — National Industrial Classification 2008 5-digit sub-class hierarchy (`Division -> Group -> Class -> Sub-class`).
4. **Daman & Diu VAT / Government State Code Tables (`ddvat.gov.in`) & PIB (`pib.gov.in`)** — Official state/UT abbreviations and RoC jurisdiction notices (e.g., RoC Jammu covering Ladakh).

### Secondary Compliance & Open Registry Sources
5. **Indian Corporate & Tax Portals:** TaxGuru, Razorpay, Quicko, FalconEbiz, IncorpX, FundRaksha, LegalJini, CAclubindia, CS Pratik, CA Preeti Aggarwal.
6. **Live MCA-Derived Registries & Open Schemas:** ZaubaCorp, Tofler, InstaFinancials, Wikidata / `data.gov.in` MCA Company Master Data schema.

---

## 2. CIN Specification (21 Characters)

**Example:** `L17110MH1973PLC019786` (Reliance Industries Limited — verified active CIN on MCA/ZaubaCorp)  
**Overall Confidence:** High  

| Position (1-indexed) | Length | Segment Name | Rule | Source & Confidence |
| :--- | :--- | :--- | :--- | :--- |
| **1** | 1 | **Listing Status** | `L` (Listed on a recognized stock exchange) or `U` (Unlisted) | MCA / TaxGuru / Quicko — **High** |
| **2–6** | 5 | **Industry (NIC) Code** | 5 numeric digits (`00000`–`99999`), representing NIC classification at incorporation. **Do not reject unknown codes** (historical CINs use older NIC-1998/2004 codes as well as NIC-2008, and MoSPI periodically revises codes). | MCA / MoSPI NIC-2008 / FalconEbiz — **High** |
| **7–8** | 2 | **State or RoC Code** | 2 uppercase letters from the 38 verified codes in Section 2.2. | MCA / `data.gov.in` / `ddvat.gov.in` / Compliance portals — **High** (standard states) / **Medium** (legacy RoC & transition codes) |
| **9–12** | 4 | **Year of Incorporation** | 4 numeric digits from `1850` to the current calendar year (evaluated dynamically via system year, e.g., `2026`). Note: Statutory registration in India began with the Joint Stock Companies Act of 1850; digitized MCA master data mostly begins around 1857. | MCA / Indian Companies Act (1850) / Kaggle/Dataful MCA datasets — **High** |
| **13–15** | 3 | **Company Type / Class** | 3 uppercase letters from the 12 verified codes in Section 2.1. | MCA-derived registries / TaxGuru / Razorpay / IncorpX — **High** (11 codes) / **Medium** (`FLC` disagreement) |
| **16–21** | 6 | **Registration Number** | 6 numeric digits (`000000`–`999999`), sequential number allotted by the jurisdictional RoC. | MCA / TaxGuru — **High** |

### 2.1 Company Type Codes (Positions 13–15) — Resolving Disagreements

| Code | Verified Meaning | Confidence | Notes & Source Disagreements |
| :--- | :--- | :--- | :--- |
| `PLC` | Public Limited Company | **High** | Standard public company limited by shares. |
| `PTC` | Private Limited Company | **High** | Standard private company limited by shares. |
| `OPC` | One Person Company | **High** | Introduced under Companies Act, 2013 (always private in nature). |
| `GOI` | Central Government Company (Government of India) | **High** | Company owned/controlled (≥ 51%) by the Central Government. |
| `SGC` | State Government Company | **High** | Company owned/controlled (≥ 51%) by a State Government. |
| `NPL` | Not-for-Profit License Company (Section 8) | **High** | Non-profit company licensed under Section 8 of Companies Act, 2013 (formerly Section 25 of 1956 Act). |
| `FTC` | Subsidiary of a Foreign Company (Private Limited) | **High** | Indian private limited subsidiary incorporated by a foreign body corporate. |
| `FLC` | **Financial Lease Company (Public Limited)** *(disputed)* | **Medium** | **Source disagreement resolved for UI:** Majority compliance portals (TaxGuru, Razorpay, CA Preeti Aggarwal, InstaFinancials) define `FLC` as *"Financial Lease Company as Public Limited"*. Some secondary registry guides and company summaries describe `FLC` as *"Public subsidiary of a foreign company"* or *"Foreign Company Limited by Shares"* (treating it as the public counterpart to `FTC`). **Parser/UI decision:** Accept `FLC` as valid and display: *"Financial Lease Company (Public Limited) — also cited in some sources as Public Subsidiary of a Foreign Company"* so professionals see the ambiguity transparently. |
| `GAP` | General Association — Public (Limited by Guarantee) | **High** | **Resolution:** Some sources say *"General Association Public"* (Razorpay) and others say *"Public Company Limited by Guarantee"* (IncorpX, FalconEbiz). Both describe the same structure: a public association formed as a company limited by guarantee without share capital (e.g., trade bodies, chambers of commerce). UI label: *"General Association — Public (Limited by Guarantee)"*. |
| `GAT` | General Association — Private (Limited by Guarantee) | **High** | **Resolution:** Same as `GAP`, for private companies limited by guarantee (e.g., clubs, mutual associations). UI label: *"General Association — Private (Limited by Guarantee)"*. |
| `ULL` | Public Limited Company with Unlimited Liability | **High** | Public company where member liability is unlimited. |
| `ULT` | Private Limited Company with Unlimited Liability | **High** | Private company where member liability is unlimited. |

#### Listing Status + Company Type Rule (`L` with `PTC` or `OPC`)
- **Rule:** If position 1 is `L` (Listed) and positions 13–15 are `PTC` or `OPC`, mark as **Warning** (not Error).
- **Rationale & Confidence:** **High.** Under the Companies Act, 2013, private companies (`PTC`) and one-person companies (`OPC`) cannot offer equity shares to the public. While a private company can technically become "listed" by issuing listed non-convertible debt securities (debentures) under SEBI LODR / Section 2(52) (or contain legacy clerical anomalies), `L` with `PTC`/`OPC` is almost always a typo for `U` (Unlisted) and warrants an explicit warning to verify.

### 2.2 State and RoC Codes (Positions 7–8)

All **38 codes** specified in the brief were verified and are accepted:

| Code | Jurisdiction / State / UT | Confidence | Variant & Historical Notes |
| :--- | :--- | :--- | :--- |
| `AN` | Andaman and Nicobar Islands | **High** | Standard UT code |
| `AP` | Andhra Pradesh | **High** | Standard state code |
| `AR` | Arunachal Pradesh | **High** | Standard state code |
| `AS` | Assam | **High** | Standard state code |
| `BR` | Bihar | **High** | Standard MCA code (`BH` exists in some non-MCA tables) |
| `CH` | Chandigarh | **High** | Standard UT code |
| `CG` | Chhattisgarh | **High** | Alternate/GST-aligned code accepted alongside `CT` |
| `CT` | Chhattisgarh | **High** | Standard MCA code accepted alongside `CG` |
| `DD` | Daman and Diu (merged UT: DNH & DD) | **High** | Retained on CINs even after 2020 UT merger |
| `DL` | Delhi | **High** | Standard NCT code (RoC Delhi also covers Haryana historically) |
| `DN` | Dadra and Nagar Haveli (merged UT: DNH & DD) | **High** | Retained on CINs even after 2020 UT merger |
| `GA` | Goa | **High** | Standard state code |
| `GJ` | Gujarat | **High** | Standard state code |
| `HP` | Himachal Pradesh | **High** | Standard state code |
| `HR` | Haryana | **High** | Standard state code |
| `JH` | Jharkhand | **High** | Standard state code |
| `JK` | Jammu and Kashmir | **High** | Standard UT/former state code |
| `KA` | Karnataka | **High** | Standard state code |
| `KL` | Kerala | **High** | Standard state code |
| `LA` | Ladakh | **High** | Official UT code for Ladakh |
| `LH` | Ladakh (Leh / transition code) | **Medium** | Seen in transition/registry records for Ladakh entities |
| `LD` | Lakshadweep | **High** | Standard UT code |
| `MH` | Maharashtra | **High** | Primary state code (RoC Mumbai & modern RoC Pune) |
| `ML` | Meghalaya | **High** | Standard state code |
| `MN` | Manipur | **High** | Standard state code |
| `MP` | Madhya Pradesh | **High** | Standard state code |
| `MZ` | Mizoram | **High** | Standard state code |
| `NL` | Nagaland | **High** | Standard state code |
| `OD` | Odisha | **High** | Current official state code (post-2011 rename) |
| `OR` | Odisha (formerly Orissa) | **High** | Historical code retained on older CINs |
| `PB` | Punjab | **High** | Standard state code |
| `PN` | Maharashtra — RoC Pune | **Medium** | Regional/legacy RoC code cited in compliance & lookup guides for Pune jurisdiction (`companysregistration.com`, `fundraksha.com`, `falconebiz.com`, `mcalookup.in`). Modern filings use `MH`. |
| `PY` | Puducherry | **High** | Standard UT code |
| `RJ` | Rajasthan | **High** | Standard state code |
| `SK` | Sikkim | **High** | Standard state code |
| `TG` | Telangana | **High** | Standard MCA/state code accepted alongside `TS` |
| `TS` | Telangana | **High** | Alternate/official state code accepted alongside `TG` |
| `TN` | Tamil Nadu | **High** | Primary state code (RoC Chennai & modern RoC Coimbatore) |
| `TZ` | Tamil Nadu — RoC Coimbatore | **Medium** | Regional/legacy RoC code cited for Coimbatore jurisdiction (`falconebiz.com`, `verified.realestate`, `zaubacorp.com`, `companysregistration.com`). Modern filings use `TN`. |
| `TR` | Tripura | **High** | Standard state code |
| `UP` | Uttar Pradesh | **High** | Standard state code |
| `UK` | Uttarakhand | **High** | Common/GST abbreviation accepted alongside `UR` and `UT` |
| `UR` | Uttarakhand | **High** | Historical/alternate MCA code accepted alongside `UK` and `UT` |
| `UT` | Uttarakhand | **High** | Standard MCA code accepted alongside `UK` and `UR` |
| `WB` | West Bengal | **High** | Standard state code |

> **Disagreement / Edge Note on Unlisted Historical Codes:** Secondary VAT/tax tables (`ddvat.gov.in`) occasionally cite `UA` (Uttaranchal), `BH` (Bihar), `MI` (Mizoram), `ME` (Meghalaya), `MR` (Maharashtra). These are **not** in the brief's verified 38-code list and are not broadly used in modern MCA CINs; if encountered, we will flag them as unrecognized state codes (error) unless you choose to include any of them before Phase 1.

---

## 3. LLPIN Specification (8 Characters: `AAA-1234`)

**Examples:** `AAB-1234`, `AAS-2513`  
**Confidence:** High  

| Position | Length | Rule | Meaning |
| :--- | :--- | :--- | :--- |
| **1–3** | 3 | Uppercase ASCII letters (`A`–`Z`) | Sequential alphabetic prefix allotted by MCA |
| **4** | 1 | Literal hyphen (`-`) | Mandatory separator |
| **5–8** | 4 | ASCII digits (`0`–`9`) | Sequential 4-digit number |

### Mandatory Display & Error Rules for LLPIN
- **No hidden metadata:** An LLPIN does **not** encode listing status, NIC industry code, state/RoC, company type, or year of incorporation. Those fields must explicitly display `"Not part of an LLPIN"` and must **never** be guessed.
- **Missing hyphen (`AAA1234`):** 7 characters matching `^[A-Z]{3}\d{4}$` is **invalid**. Error message must state that the hyphen is missing and show the corrected form (e.g., `"Missing hyphen in LLPIN. Expected format is AAA-1234; suggested correction: AAB-1234."`).
- **Lookalike / Foreign LLP note:** Foreign LLPs receive an **FLLPIN** via Form 27 on MCA, which is distinct from domestic LLPINs.

---

## 4. Lookalike Identifier Detection (Non-CIN / Non-LLPIN)

When a line is not a valid CIN or LLPIN, test against known Indian corporate/tax identifier patterns before falling back to generic length/format errors:

| Identifier | Pattern | Length | Example | Confidence | User-Facing Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PAN** | `^[A-Z]{5}\d{4}[A-Z]$` | 10 | `AABCF1234D` | **High** | `"Looks like a PAN (10-character Income Tax Permanent Account Number), not a CIN or LLPIN."` |
| **GSTIN** | `^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$` | 15 | `27AABCF1234D1Z5` | **High** | `"Looks like a GSTIN (15-character Goods & Services Tax number), not a CIN or LLPIN."` |
| **FCRN** | `^F-?\d{5,7}$` | 6–9 | `F04662`, `F06314` | **High** (`F`+5 digits verified on `dpiit.gov.in`); **Medium** (`F-`+5–7 digits in secondary guides) | `"Looks like an FCRN (Foreign Company Registration Number issued under Form FC-1), not a CIN or LLPIN."` |

> *Source note on FCRN:* Official `dpiit.gov.in` records and `instafinancials.com` show 6-character FCRNs (`F04662`, `F06314`, `F06509`, `F06655`, `F02869` — `F` + 5 digits), while some blogs (`taxbrollp.com`) describe `F-XXXXXXX`. Matching `^F-?\d{5,7}$` handles both cleanly.

---

## 5. Normalization, Multi-Fault Reporting, Duplicates & Limits

1. **Normalization Order & Transparency:**
   - Preserve original raw text and 1-indexed original line number.
   - Strip invisible Unicode characters (`\uFEFF` BOM, `\u200B`–`\u200D` zero-width chars, `\u2060` word joiner, `\u00AD` soft hyphen, `\u00A0` NBSP converted/trimmed).
   - Trim leading/trailing whitespace.
   - Strip list numbering prefixes (e.g., `1. `, `1) `, `(1) `, `- `, `* `, `• `) when followed by content.
   - Strip trailing commas/semicolons (`L17110MH1973PLC019786,`) and matching surrounding single/double quotes copied from Excel (`"..."` / `'...'`).
   - Convert ASCII lowercase to uppercase.
   - Record every transformation applied (e.g., `"Trimmed spaces, removed quotes, converted to uppercase"`) and display it when the normalized value differs from raw input.
2. **Blank Lines:** Skip blank/whitespace-only lines in results, but **preserve original 1-indexed line numbers** for every non-blank line.
3. **Multi-Fault Reporting:**
   - Never stop at the first error on a line.
   - If length ≠ 21 and ≠ 8 (and not a missing-hyphen LLPIN or PAN/GSTIN/FCRN lookalike), state exact length found vs expected (`21 for CIN, 8 for LLPIN`).
   - If length == 21 (or clearly a malformed CIN with 21 non-space chars), validate **all 6 segments independently** and report every fault with exact 1-indexed positions (`Position 1`, `Characters 2–6`, `Characters 7–8`, `Characters 9–12`, `Characters 13–15`, `Characters 16–21`).
   - **OCR / Lookalike Character Hints:** Inside numeric segments (positions 2–6, 9–12, 16–21, or LLPIN digits 5–8), detect common letter-for-digit confusions (`O` -> `0`, `I`/`L` -> `1`, `S` -> `5`, `B` -> `8`, `Z` -> `2`) and mention the likely correction (e.g., `"Characters 9–12 should be a 4-digit year, found 19O3. The letter O may be a zero."`). Inside letter segments (positions 1, 7–8, 13–15, or LLPIN letters 1–3), detect digit-for-letter confusions (`0` -> `O`, `1` -> `I` or `L`, `5` -> `S`, `8` -> `B`).
4. **Duplicate Detection:** Track seen canonical normalized identifiers across processed lines. Flag duplicates with `"Duplicate of line N"` referencing the first occurrence's original line number (while still decoding the identifier).
5. **10,000-Line Limit:** Process the first **10,000 non-blank lines** and display a clear banner stating how many total non-blank lines were pasted, that 10,000 were processed, and how many were skipped. Never drop lines silently.
6. **Format vs. Existence Disclaimer:** Explicitly state near the results: *"Valid means the identifier matches the MCA format rules. It does not verify that the company or LLP is active or exists in the MCA registry."*

---

## 6. `filesure.in` Audience & Tone Notes

- `filesure.in` (Filesure India Private Limited, CIN `U62013MH2023PTC411571`) serves CAs, CSs, lawyers, lending/KYB teams, and business owners working with MCA filings (AOC-4 XBRL, MGT-7, master data).
- Tone is **calm, precise, utilitarian, and trustworthy** — plain corporate/compliance English, zero marketing hype, zero emojis, clear legal disclaimers.

---

## 7. Test Cases (30 Cases with Expected Outputs)

| # | Raw Input (with Line #) | Expected Normalization Notes | Expected Status | Expected Diagnostics / Decoded Output |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `L17110MH1973PLC019786` (Line 1) | None | **Valid (CIN)** | Listed (`L`), NIC `17110`, State `MH` (Maharashtra), Year `1973`, Type `PLC` (Public Limited Company), Reg `019786`. |
| 2 | `U62013MH2023PTC411571` (Line 1) | None | **Valid (CIN)** | Unlisted (`U`), NIC `62013`, State `MH` (Maharashtra), Year `2023`, Type `PTC` (Private Limited Company), Reg `411571`. |
| 3 | `U72900KA2019OPC123456` (Line 1) | None | **Valid (CIN)** | Unlisted (`U`), NIC `72900`, State `KA` (Karnataka), Year `2019`, Type `OPC` (One Person Company), Reg `123456`. |
| 4 | `U40100DL1989GOI035678` (Line 1) | None | **Valid (CIN)** | Type `GOI` (Central Government Company), Year `1989`, State `DL` (Delhi). |
| 5 | `U40101TG2014SGC094321` (Line 1) | None | **Valid (CIN)** | State `TG` (Telangana), Type `SGC` (State Government Company). |
| 6 | `U85300MH2021NPL360123` (Line 1) | None | **Valid (CIN)** | Type `NPL` (Not-for-Profit License Company / Section 8). |
| 7 | `U74999TG2017FTC116069` (Line 1) | None | **Valid (CIN)** | Type `FTC` (Subsidiary of a Foreign Company — Private Limited). |
| 8 | `U65910MH1995FLC089012` (Line 1) | None | **Valid (CIN)** | Type `FLC` (Financial Lease Company (Public Limited) — also cited as Public Subsidiary of a Foreign Company). |
| 9 | `U91110DL1992GAP048123` (Line 1) | None | **Valid (CIN)** | Type `GAP` (General Association — Public, Limited by Guarantee). |
| 10 | `U91990TN2005GAT056789` (Line 1) | None | **Valid (CIN)** | Type `GAT` (General Association — Private, Limited by Guarantee). |
| 11 | `U67120MH2001ULL131415` (Line 1) | None | **Valid (CIN)** | Type `ULL` (Public Limited Company with Unlimited Liability). |
| 12 | `U74900KA2010ULT054321` (Line 1) | None | **Valid (CIN)** | Type `ULT` (Private Limited Company with Unlimited Liability). |
| 13 | `U46411OD2025OPC048138` and `U27109OR1998PLC005432` (Lines 1–2) | None | **Valid (CIN)** ×2 | Both Odisha variants `OD` and `OR` accepted and labeled Odisha. |
| 14 | `U72200TS2018PTC123456`, `U72200CT2015PTC001234`, `U72200CG2016PTC002345` | None | **Valid (CIN)** ×3 | `TS` (Telangana), `CT` & `CG` (Chhattisgarh) all accepted. |
| 15 | `U74999UT2012PTC000111`, `U74999UR2008PTC000222`, `U74999UK2020PTC000333` | None | **Valid (CIN)** ×3 | All three Uttarakhand codes (`UT`, `UR`, `UK`) accepted. |
| 16 | `U72900PN2004PTC019876`, `U17111TZ2001PTC009876`, `U55101LA2021PTC000123`, `U55101LH2022PTC000456`, `U74999DD2010PTC004321`, `U74999DN2012PTC000987`, `U01100AN2015PTC000555`, `U61100LD2018PLC000012` | None | **Valid (CIN)** ×8 | Verifies Pune RoC (`PN`), Coimbatore RoC (`TZ`), Ladakh (`LA`, `LH`), Daman & Diu (`DD`), Dadra & Nagar Haveli (`DN`), Andaman & Nicobar (`AN`), Lakshadweep (`LD`). |
| 17 | `U99999MH1850PLC000001` (Line 1) | None | **Valid (CIN)** | Boundary year `1850` accepted; unknown/unlisted 5-digit NIC `99999` accepted without rejection. |
| 18 | `U12345DL2026PTC999999` (Line 1) | None | **Valid (CIN)** | Current year `2026` accepted (upper boundary). |
| 19 | `  1. "l17110mh1973plc019786",\u200B  ` (Line 4 after 3 blank lines) | Removed list prefix `1. `, stripped quotes `"..."`, removed trailing comma, removed invisible character (`U+200B`), trimmed spaces, uppercased | **Valid (CIN)** | Line number reported as **4**; displays normalization summary; decoded as Listed, `17110`, `MH`, `1973`, `PLC`, `019786`. |
| 20 | `AAB-1234` and `  'aas-2513',` | Line 2: trimmed spaces, stripped quotes, removed trailing comma, uppercased | **Valid (LLPIN)** ×2 | Type: LLPIN. Listing status, NIC, State, Year, Company Type all show `"Not part of an LLPIN"`. |
| 21 | `AAB1234` (Line 1) | None | **Invalid (LLPIN format)** | `"Missing hyphen in LLPIN. Expected format is AAA-1234 (3 letters, hyphen, 4 digits). Suggested correction: AAB-1234."` |
| 22 | `L72900MH2020PTC123456` (Line 1) | None | **Warning (CIN)** | Decoded normally, plus warning: `"Listed (L) status is unusual with Private Limited (PTC) — private companies cannot list equity shares; check if 'L' should be 'U' (unless debt-listed)."` |
| 23 | `L72900KA2021OPC123456` (Line 1) | None | **Warning (CIN)** | Decoded normally, plus warning: `"Listed (L) status conflicts with One Person Company (OPC) — OPCs cannot be listed; check if 'L' should be 'U'."` |
| 24 | `X1711ZXX19O3XYZ01978A` (Line 1) | None | **Invalid (CIN — 6 faults)** | Reports **all 6 faults** in one result: (1) Pos 1 `X` invalid (`L`/`U`); (2) Pos 2–6 `1711Z` must be 5 digits (`Z` may be `2`); (3) Pos 7–8 `XX` unrecognized state/RoC code; (4) Pos 9–12 `19O3` must be a year (`O` may be `0`); (5) Pos 13–15 `XYZ` unknown company type; (6) Pos 16–21 `01978A` must be 6 digits. |
| 25 | `U62013MH2023PTC41157` (Line 1) | None | **Invalid (Length)** | `"Found 20 characters; expected 21 characters for a CIN (or 8 for an LLPIN like AAA-1234). Registration number at positions 16–20 has 5 digits instead of 6."` |
| 26 | `U62013MH1849PTC411571` and `U62013MH2099PTC411571` (Lines 1–2) | None | **Invalid (Year bounds)** ×2 | Line 1: `"Characters 9–12 (1849) are before 1850, the earliest Indian Companies Act year."` Line 2: `"Characters 9–12 (2099) are in the future (valid range: 1850–2026)."` |
| 27 | `AABCF1234D`, `27AABCF1234D1Z5`, `F04662` (Lines 1–3) | None | **Invalid (Lookalikes)** ×3 | Line 1: `"Looks like a PAN (10 characters), not a CIN or LLPIN."` Line 2: `"Looks like a GSTIN (15 characters), not a CIN or LLPIN."` Line 3: `"Looks like an FCRN (Foreign Company Registration Number), not a CIN or LLPIN."` |
| 28 | Line 1: `L17110MH1973PLC019786`, Line 2: *(blank)*, Line 3: `L17110MH1973PLC019786` | None | **Valid + Duplicate Flag** | Line 1 valid; Line 2 skipped; Line 3 preserves line number **3**, decodes CIN, and flags `"Duplicate of line 1"`. |
| 29 | `HELLO WORLD`, `12345`, `=HYPERLINK("http://evil.com","click")` | None | **Invalid (Non-ID)** ×3 | Helpful plain-language error showing character count vs expected (no crash, no formula execution on CSV export — escaped with leading `'` when exporting `=`, `+`, `-`, `@`, `\t`, `\r`). |
| 30 | `10,005` non-blank lines (e.g., 10,000 valid CINs + 5 extra lines) | None | **Cap Applied** | First `10,000` non-blank lines parsed; banner explains limit (`10,000 of 10,005 non-blank lines processed; 5 lines after line 10,000 were not checked`). |
