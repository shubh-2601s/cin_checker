import {
  COMPANY_TYPES,
  DEFAULT_MAX_LINES,
  LEGACY_STATE_HINTS,
  LISTING_STATUS_MAP,
  MIN_INCORPORATION_YEAR,
  NOT_PART_OF_LLPIN,
  STATE_CODES,
} from './constants';
import { normalizeLine } from './normalize';
import { getDigitConfusionHint, getLetterConfusionHint } from './ocrHints';
import type {
  BatchParseResult,
  CinSegment,
  DecodedFields,
  LineFault,
  LineStatus,
  LineWarning,
  LookalikeMatch,
  ParseBatchOptions,
  ParsedLineResult,
} from './types';

const PAN_REGEX = /^[A-Z]{5}\d{4}[A-Z]$/;
const GSTIN_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const FCRN_REGEX = /^F-?\d{5,7}$/;
const LLPIN_EXACT_REGEX = /^[A-Z]{3}-\d{4}$/;
const LLPIN_MISSING_HYPHEN_REGEX = /^[A-Z]{3}\d{4}$/;
const LLPIN_HYPHEN_ATTEMPT_REGEX = /^[A-Z0-9]{3}-[A-Z0-9]{4}$/;

function detectLookalike(normalized: string): LookalikeMatch | undefined {
  if (PAN_REGEX.test(normalized)) {
    return {
      kind: 'PAN',
      label: 'PAN (Permanent Account Number)',
      explanation:
        'Looks like a PAN (10-character Income Tax Permanent Account Number), not a CIN or LLPIN.',
    };
  }

  if (GSTIN_REGEX.test(normalized)) {
    return {
      kind: 'GSTIN',
      label: 'GSTIN (Goods & Services Tax ID)',
      explanation:
        'Looks like a GSTIN (15-character Goods & Services Tax number), not a CIN or LLPIN.',
    };
  }

  if (FCRN_REGEX.test(normalized)) {
    return {
      kind: 'FCRN',
      label: 'FCRN (Foreign Company Registration Number)',
      explanation:
        'Looks like an FCRN (Foreign Company Registration Number issued under Form FC-1), not a CIN or LLPIN.',
    };
  }

  return undefined;
}

function appendHint(baseMessage: string, hint?: string): string {
  return hint ? `${baseMessage} ${hint}` : baseMessage;
}

function parseCinSegments(
  code: string,
  currentYear: number
): {
  segments: CinSegment[];
  faults: LineFault[];
  warnings: LineWarning[];
  decoded: DecodedFields;
} {
  const faults: LineFault[] = [];
  const warnings: LineWarning[] = [];

  // 1. Listing status (Position 1)
  const listingVal = code.slice(0, 1);
  const listingValid = listingVal === 'L' || listingVal === 'U';
  let listingMeaning = listingValid ? LISTING_STATUS_MAP[listingVal] : 'Invalid listing status';
  let listingFaultMsg: string | undefined;
  if (!listingValid) {
    const hint = getLetterConfusionHint(listingVal);
    listingFaultMsg = appendHint(
      `Position 1 should be L (listed) or U (unlisted), found ${listingVal}.`,
      hint
    );
    faults.push({
      segmentKey: 'listingStatus',
      positionLabel: 'Position 1',
      found: listingVal,
      message: listingFaultMsg,
      hint,
    });
  }

  // 2. Industry / NIC code (Positions 2-6)
  const nicVal = code.slice(1, 6);
  const nicValid = /^\d{5}$/.test(nicVal);
  const nicMeaning = nicValid
    ? `NIC industry code ${nicVal} (5-digit activity code; unvalidated against specific NIC tables)`
    : 'Invalid industry (NIC) code';
  let nicFaultMsg: string | undefined;
  if (!nicValid) {
    const hint = getDigitConfusionHint(nicVal);
    nicFaultMsg = appendHint(
      `Characters 2–6 should be a 5-digit industry (NIC) code, found ${nicVal}.`,
      hint
    );
    faults.push({
      segmentKey: 'nicCode',
      positionLabel: 'Characters 2–6',
      found: nicVal,
      message: nicFaultMsg,
      hint,
    });
  }

  // 3. State or RoC code (Positions 7-8)
  const stateVal = code.slice(6, 8);
  const stateInfo = STATE_CODES[stateVal];
  const stateValid = Boolean(stateInfo);
  const stateMeaning = stateInfo
    ? `${stateInfo.name} (${stateVal})`
    : 'Unrecognized state or RoC code';
  let stateFaultMsg: string | undefined;
  if (!stateValid) {
    const legacyHint = LEGACY_STATE_HINTS[stateVal];
    const ocrHint = getLetterConfusionHint(stateVal);
    const combinedHint = legacyHint ?? ocrHint;
    stateFaultMsg = appendHint(
      `Characters 7–8 should be a recognized MCA state or RoC code, found ${stateVal}.`,
      combinedHint
    );
    faults.push({
      segmentKey: 'stateCode',
      positionLabel: 'Characters 7–8',
      found: stateVal,
      message: stateFaultMsg,
      hint: combinedHint,
    });
  }

  // 4. Year of incorporation (Positions 9-12)
  const yearVal = code.slice(8, 12);
  const isFourDigits = /^\d{4}$/.test(yearVal);
  const numericYear = isFourDigits ? Number(yearVal) : NaN;
  const yearValid =
    isFourDigits && numericYear >= MIN_INCORPORATION_YEAR && numericYear <= currentYear;
  const yearMeaning = yearValid
    ? `Incorporated in ${yearVal}`
    : 'Invalid year of incorporation';
  let yearFaultMsg: string | undefined;
  if (!isFourDigits) {
    const hint = getDigitConfusionHint(yearVal);
    yearFaultMsg = appendHint(
      `Characters 9–12 should be a year, found ${yearVal}.`,
      hint
    );
    faults.push({
      segmentKey: 'year',
      positionLabel: 'Characters 9–12',
      found: yearVal,
      message: yearFaultMsg,
      hint,
    });
  } else if (numericYear < MIN_INCORPORATION_YEAR) {
    yearFaultMsg = `Characters 9–12 should be a year from ${MIN_INCORPORATION_YEAR} to ${currentYear}, found ${yearVal} (earlier than the Companies Act of 1850).`;
    faults.push({
      segmentKey: 'year',
      positionLabel: 'Characters 9–12',
      found: yearVal,
      message: yearFaultMsg,
    });
  } else if (numericYear > currentYear) {
    yearFaultMsg = `Characters 9–12 should be a year from ${MIN_INCORPORATION_YEAR} to ${currentYear}, found ${yearVal} (future year).`;
    faults.push({
      segmentKey: 'year',
      positionLabel: 'Characters 9–12',
      found: yearVal,
      message: yearFaultMsg,
    });
  }

  // 5. Company type (Positions 13-15)
  const typeVal = code.slice(12, 15);
  const typeInfo = COMPANY_TYPES[typeVal];
  const typeValid = Boolean(typeInfo);
  const typeMeaning = typeInfo
    ? `${typeInfo.label} (${typeVal})`
    : 'Unrecognized company type code';
  let typeFaultMsg: string | undefined;
  if (!typeValid) {
    const hint = getLetterConfusionHint(typeVal);
    typeFaultMsg = appendHint(
      `Characters 13–15 should be a recognized company type code (e.g., PLC, PTC, OPC), found ${typeVal}.`,
      hint
    );
    faults.push({
      segmentKey: 'companyType',
      positionLabel: 'Characters 13–15',
      found: typeVal,
      message: typeFaultMsg,
      hint,
    });
  }

  // 6. Registration number (Positions 16-21)
  const regVal = code.slice(15, 21);
  const regValid = /^\d{6}$/.test(regVal);
  const regMeaning = regValid
    ? `RoC registration number ${regVal}`
    : 'Invalid registration number';
  let regFaultMsg: string | undefined;
  if (!regValid) {
    const hint = getDigitConfusionHint(regVal);
    regFaultMsg = appendHint(
      `Characters 16–21 should be a 6-digit registration number, found ${regVal}.`,
      hint
    );
    faults.push({
      segmentKey: 'registrationNumber',
      positionLabel: 'Characters 16–21',
      found: regVal,
      message: regFaultMsg,
      hint,
    });
  }

  // Warning: L with PTC or OPC (non-fatal)
  let hasListingTypeWarning = false;
  if (listingVal === 'L' && (typeVal === 'PTC' || typeVal === 'OPC')) {
    hasListingTypeWarning = true;
    const warningMsg =
      typeVal === 'OPC'
        ? 'Listed (L) status conflicts with One Person Company (OPC): OPCs cannot list shares on a stock exchange. Verify if position 1 should be U.'
        : 'Listed (L) status is unusual with Private Limited (PTC): private companies cannot list equity shares (unless debt-listed). Verify if position 1 should be U.';
    warnings.push({
      code: 'LISTED_PRIVATE_OR_OPC',
      message: warningMsg,
    });
    if (listingValid) {
      listingMeaning = `${listingMeaning} — unusual with ${typeVal}`;
    }
  }

  const segments: CinSegment[] = [
    {
      key: 'listingStatus',
      label: 'Listing status',
      positionLabel: 'Position 1',
      startIndex: 0,
      endIndex: 1,
      value: listingVal,
      decodedMeaning: listingMeaning,
      isValid: listingValid,
      isWarning: hasListingTypeWarning && listingValid,
      faultMessage: listingFaultMsg,
    },
    {
      key: 'nicCode',
      label: 'Industry (NIC) code',
      positionLabel: 'Positions 2–6',
      startIndex: 1,
      endIndex: 6,
      value: nicVal,
      decodedMeaning: nicMeaning,
      isValid: nicValid,
      faultMessage: nicFaultMsg,
    },
    {
      key: 'stateCode',
      label: 'State or RoC',
      positionLabel: 'Positions 7–8',
      startIndex: 6,
      endIndex: 8,
      value: stateVal,
      decodedMeaning: stateMeaning,
      isValid: stateValid,
      faultMessage: stateFaultMsg,
      note: stateInfo?.note,
    },
    {
      key: 'year',
      label: 'Year of incorporation',
      positionLabel: 'Positions 9–12',
      startIndex: 8,
      endIndex: 12,
      value: yearVal,
      decodedMeaning: yearMeaning,
      isValid: yearValid,
      faultMessage: yearFaultMsg,
    },
    {
      key: 'companyType',
      label: 'Company type',
      positionLabel: 'Positions 13–15',
      startIndex: 12,
      endIndex: 15,
      value: typeVal,
      decodedMeaning: typeMeaning,
      isValid: typeValid,
      isWarning: hasListingTypeWarning && typeValid,
      faultMessage: typeFaultMsg,
      note: typeInfo?.note,
    },
    {
      key: 'registrationNumber',
      label: 'Registration number',
      positionLabel: 'Positions 16–21',
      startIndex: 15,
      endIndex: 21,
      value: regVal,
      decodedMeaning: regMeaning,
      isValid: regValid,
      faultMessage: regFaultMsg,
    },
  ];

  const decoded: DecodedFields = {
    listingStatus: listingMeaning,
    nicCode: nicValid ? nicVal : `Invalid (${nicVal})`,
    stateOrRoc: stateMeaning,
    yearOfIncorporation: yearValid ? yearVal : `Invalid (${yearVal})`,
    companyType: typeMeaning,
    registrationNumber: regValid ? regVal : `Invalid (${regVal})`,
  };

  return { segments, faults, warnings, decoded };
}

function parseLlpinAttempt(normalized: string): Omit<ParsedLineResult, 'lineNumber' | 'raw' | 'normalization' | 'duplicateOfLine'> {
  if (LLPIN_EXACT_REGEX.test(normalized)) {
    return {
      normalized,
      kind: 'LLPIN',
      status: 'valid',
      segments: null,
      decoded: {
        listingStatus: NOT_PART_OF_LLPIN,
        nicCode: NOT_PART_OF_LLPIN,
        stateOrRoc: NOT_PART_OF_LLPIN,
        yearOfIncorporation: NOT_PART_OF_LLPIN,
        companyType: 'Limited Liability Partnership (LLPIN)',
        registrationNumber: normalized,
      },
      faults: [],
      warnings: [],
    };
  }

  if (LLPIN_MISSING_HYPHEN_REGEX.test(normalized)) {
    const corrected = `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
    return {
      normalized,
      kind: 'LLPIN',
      status: 'invalid',
      segments: null,
      decoded: null,
      faults: [
        {
          positionLabel: 'Position 4',
          found: normalized,
          message: `Missing hyphen in LLPIN. Found 7 characters (${normalized}); expected 8 characters (AAA-1234). Corrected form: ${corrected}.`,
        },
      ],
      warnings: [],
      suggestedFix: corrected,
    };
  }

  // 8-character hyphenated LLPIN attempt (e.g., A1B-12O4) -> report all segment faults
  const prefix = normalized.slice(0, 3);
  const suffix = normalized.slice(4, 8);
  const faults: LineFault[] = [];

  if (!/^[A-Z]{3}$/.test(prefix)) {
    const hint = getLetterConfusionHint(prefix);
    faults.push({
      positionLabel: 'Characters 1–3',
      found: prefix,
      message: appendHint(`Characters 1–3 of an LLPIN should be letters, found ${prefix}.`, hint),
      hint,
    });
  }

  if (!/^\d{4}$/.test(suffix)) {
    const hint = getDigitConfusionHint(suffix);
    faults.push({
      positionLabel: 'Characters 5–8',
      found: suffix,
      message: appendHint(`Characters 5–8 of an LLPIN should be 4 digits, found ${suffix}.`, hint),
      hint,
    });
  }

  return {
    normalized,
    kind: 'LLPIN',
    status: 'invalid',
    segments: null,
    decoded: null,
    faults,
    warnings: [],
  };
}

function buildWrongLengthFaults(normalized: string): LineFault[] {
  const len = normalized.length;
  const faults: LineFault[] = [
    {
      found: `${len} characters`,
      message: `Found ${len} character${len === 1 ? '' : 's'}; expected 21 characters for a CIN or 8 characters (AAA-1234) for an LLPIN.`,
    },
  ];

  if (/\s/.test(normalized)) {
    const compact = normalized.replace(/\s+/g, '');
    if (compact.length === 21 || LLPIN_EXACT_REGEX.test(compact)) {
      faults.push({
        message: `Contains internal spaces. Removing spaces gives ${compact.length} characters (${compact}).`,
      });
    } else {
      faults.push({
        message: 'Contains internal spaces inside the identifier.',
      });
    }
  } else if (/^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d+$/.test(normalized) && len !== 21) {
    const regDigits = normalized.slice(15);
    faults.push({
      segmentKey: 'registrationNumber',
      positionLabel: `Characters 16–${len}`,
      found: regDigits,
      message: `Registration number at the end has ${regDigits.length} digit${regDigits.length === 1 ? '' : 's'} instead of 6.`,
    });
  }

  return faults;
}

/**
 * Parses and validates a single non-empty line into a structured result.
 */
export function parseSingleLine(
  raw: string,
  lineNumber: number,
  currentYear: number = new Date().getFullYear()
): Omit<ParsedLineResult, 'duplicateOfLine'> {
  const normalization = normalizeLine(raw);
  const s = normalization.normalized;

  if (s.length === 0) {
    return {
      lineNumber,
      raw,
      normalized: s,
      normalization,
      kind: 'UNKNOWN',
      status: 'invalid',
      segments: null,
      decoded: null,
      faults: [
        {
          message: 'No identifier found after removing quotes or punctuation.',
        },
      ],
      warnings: [],
    };
  }

  // 1. LLPIN valid, missing-hyphen, or hyphenated 8-char attempt
  if (
    LLPIN_EXACT_REGEX.test(s) ||
    LLPIN_MISSING_HYPHEN_REGEX.test(s) ||
    LLPIN_HYPHEN_ATTEMPT_REGEX.test(s)
  ) {
    const llpinResult = parseLlpinAttempt(s);
    return {
      lineNumber,
      raw,
      normalization,
      ...llpinResult,
    };
  }

  // 2. Known lookalike identifiers (PAN, GSTIN, FCRN)
  const lookalike = detectLookalike(s);
  if (lookalike) {
    return {
      lineNumber,
      raw,
      normalized: s,
      normalization,
      kind: 'UNKNOWN',
      status: 'invalid',
      segments: null,
      decoded: null,
      faults: [{ message: lookalike.explanation }],
      warnings: [],
      lookalike,
    };
  }

  // 3. Exact 21-character CIN candidate -> report all segment faults independently
  if (s.length === 21 && !/\s/.test(s)) {
    const { segments, faults, warnings, decoded } = parseCinSegments(s, currentYear);
    let status: LineStatus = 'valid';
    if (faults.length > 0) {
      status = 'invalid';
    } else if (warnings.length > 0) {
      status = 'warning';
    }

    return {
      lineNumber,
      raw,
      normalized: s,
      normalization,
      kind: 'CIN',
      status,
      segments,
      decoded,
      faults,
      warnings,
    };
  }

  // 4. Everything else -> helpful length / spacing diagnosis
  return {
    lineNumber,
    raw,
    normalized: s,
    normalization,
    kind: 'UNKNOWN',
    status: 'invalid',
    segments: null,
    decoded: null,
    faults: buildWrongLengthFaults(s),
    warnings: [],
  };
}

/**
 * Parses a multi-line text input (one identifier per line) in the browser.
 * Skips blank lines while preserving original 1-indexed line numbers, tracks duplicates,
 * and caps processing at maxLines (default 10,000 non-blank lines).
 */
export function parseBatch(input: string, options: ParseBatchOptions = {}): BatchParseResult {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const maxLines = options.maxLines ?? DEFAULT_MAX_LINES;
  const currentYear = options.currentYear ?? new Date().getFullYear();

  const rawLines = input.length === 0 ? [] : input.split(/\r\n|\r|\n/);
  const totalRawLines = rawLines.length;

  const results: ParsedLineResult[] = [];
  const firstSeenLine = new Map<string, number>();

  let nonBlankLines = 0;
  let skippedOverLimit = 0;
  let validCount = 0;
  let warningCount = 0;
  let invalidCount = 0;
  let duplicateCount = 0;
  let cinCount = 0;
  let llpinCount = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i] ?? '';
    // Skip blank/invisible-only lines without losing original 1-indexed line number
    if (raw.replace(/[\uFEFF\u200B-\u200D\u2060\u00AD\u034F\u061C\u180E\s]/g, '').length === 0) {
      continue;
    }

    nonBlankLines++;
    if (results.length >= maxLines) {
      skippedOverLimit++;
      continue;
    }

    const lineNumber = i + 1;
    const parsed = parseSingleLine(raw, lineNumber, currentYear);

    let duplicateOfLine: number | null = null;
    if (parsed.normalized.length > 0) {
      const existingLine = firstSeenLine.get(parsed.normalized);
      if (existingLine !== undefined) {
        duplicateOfLine = existingLine;
        duplicateCount++;
      } else {
        firstSeenLine.set(parsed.normalized, lineNumber);
      }
    }

    if (parsed.status === 'valid') validCount++;
    else if (parsed.status === 'warning') warningCount++;
    else invalidCount++;

    if (parsed.kind === 'CIN') cinCount++;
    else if (parsed.kind === 'LLPIN') llpinCount++;

    results.push({
      ...parsed,
      duplicateOfLine,
    });
  }

  const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    results,
    summary: {
      totalRawLines,
      nonBlankLines,
      processedLines: results.length,
      skippedOverLimit,
      limitApplied: skippedOverLimit > 0,
      validCount,
      warningCount,
      invalidCount,
      duplicateCount,
      cinCount,
      llpinCount,
      processingTimeMs: Math.max(0, Number((endMs - startMs).toFixed(2))),
    },
  };
}
