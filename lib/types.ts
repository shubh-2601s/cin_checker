export type IdentifierKind = 'CIN' | 'LLPIN' | 'UNKNOWN';

export type LineStatus = 'valid' | 'warning' | 'invalid';

export type SegmentKey =
  | 'listingStatus'
  | 'nicCode'
  | 'stateCode'
  | 'year'
  | 'companyType'
  | 'registrationNumber';

export interface CinSegment {
  key: SegmentKey;
  label: string;
  positionLabel: string;
  startIndex: number;
  endIndex: number;
  value: string;
  decodedMeaning: string;
  isValid: boolean;
  isWarning?: boolean;
  faultMessage?: string;
  note?: string;
}

export interface LineFault {
  segmentKey?: SegmentKey;
  positionLabel?: string;
  found?: string;
  message: string;
  hint?: string;
}

export interface LineWarning {
  code: 'LISTED_PRIVATE_OR_OPC';
  message: string;
}

export interface LookalikeMatch {
  kind: 'PAN' | 'GSTIN' | 'FCRN';
  label: string;
  explanation: string;
}

export type NormalizationChange =
  | 'removed_invisible'
  | 'trimmed_whitespace'
  | 'stripped_list_prefix'
  | 'stripped_quotes'
  | 'stripped_trailing_punctuation'
  | 'uppercased';

export interface NormalizationInfo {
  raw: string;
  normalized: string;
  wasChanged: boolean;
  changes: NormalizationChange[];
  summary: string;
}

export interface DecodedFields {
  listingStatus: string;
  nicCode: string;
  stateOrRoc: string;
  yearOfIncorporation: string;
  companyType: string;
  registrationNumber: string;
}

export interface ParsedLineResult {
  lineNumber: number;
  raw: string;
  normalized: string;
  normalization: NormalizationInfo;
  kind: IdentifierKind;
  status: LineStatus;
  segments: CinSegment[] | null;
  decoded: DecodedFields | null;
  faults: LineFault[];
  warnings: LineWarning[];
  duplicateOfLine: number | null;
  suggestedFix?: string;
  lookalike?: LookalikeMatch;
}

export interface BatchSummary {
  totalRawLines: number;
  nonBlankLines: number;
  processedLines: number;
  skippedOverLimit: number;
  limitApplied: boolean;
  validCount: number;
  warningCount: number;
  invalidCount: number;
  duplicateCount: number;
  cinCount: number;
  llpinCount: number;
  processingTimeMs: number;
}

export interface BatchParseResult {
  results: ParsedLineResult[];
  summary: BatchSummary;
}

export interface ParseBatchOptions {
  maxLines?: number;
  currentYear?: number;
}
