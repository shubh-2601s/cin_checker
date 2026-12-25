export interface StateCodeInfo {
  name: string;
  note?: string;
}

export interface CompanyTypeInfo {
  label: string;
  description: string;
  note?: string;
}

export const MIN_INCORPORATION_YEAR = 1850;
export const DEFAULT_MAX_LINES = 10_000;
export const NOT_PART_OF_LLPIN = 'Not part of an LLPIN';

export const LISTING_STATUS_MAP: Record<'L' | 'U', string> = {
  L: 'Listed (on a recognized stock exchange)',
  U: 'Unlisted',
};

/**
 * All 45 verified State and RoC codes accepted in positions 7-8 of an Indian CIN.
 * Includes official variants for Odisha, Telangana, Uttarakhand, Chhattisgarh,
 * merged Union Territories, Ladakh, and legacy RoC jurisdiction codes (PN, TZ).
 */
export const STATE_CODES: Readonly<Record<string, StateCodeInfo>> = {
  AN: { name: 'Andaman and Nicobar Islands' },
  AP: { name: 'Andhra Pradesh' },
  AR: { name: 'Arunachal Pradesh' },
  AS: { name: 'Assam' },
  BR: { name: 'Bihar' },
  CH: { name: 'Chandigarh' },
  CG: { name: 'Chhattisgarh', note: 'Alternate/GST-style code accepted alongside CT' },
  CT: { name: 'Chhattisgarh', note: 'Standard MCA code accepted alongside CG' },
  DD: { name: 'Daman and Diu', note: 'Retained on CINs after UT merger into DNH & DD' },
  DL: { name: 'Delhi' },
  DN: { name: 'Dadra and Nagar Haveli', note: 'Retained on CINs after UT merger into DNH & DD' },
  GA: { name: 'Goa' },
  GJ: { name: 'Gujarat' },
  HP: { name: 'Himachal Pradesh' },
  HR: { name: 'Haryana' },
  JH: { name: 'Jharkhand' },
  JK: { name: 'Jammu and Kashmir' },
  KA: { name: 'Karnataka' },
  KL: { name: 'Kerala' },
  LA: { name: 'Ladakh', note: 'Standard UT code accepted alongside LH' },
  LH: { name: 'Ladakh (Leh / transition code)', note: 'Regional/transition code accepted alongside LA' },
  LD: { name: 'Lakshadweep' },
  MH: { name: 'Maharashtra' },
  ML: { name: 'Meghalaya' },
  MN: { name: 'Manipur' },
  MP: { name: 'Madhya Pradesh' },
  MZ: { name: 'Mizoram' },
  NL: { name: 'Nagaland' },
  OD: { name: 'Odisha', note: 'Current official state code accepted alongside historical OR' },
  OR: { name: 'Odisha (formerly Orissa)', note: 'Historical state code retained on older CINs' },
  PB: { name: 'Punjab' },
  PN: { name: 'Maharashtra (RoC Pune)', note: 'Regional/legacy RoC code for Pune jurisdiction' },
  PY: { name: 'Puducherry' },
  RJ: { name: 'Rajasthan' },
  SK: { name: 'Sikkim' },
  TG: { name: 'Telangana', note: 'Standard MCA code accepted alongside TS' },
  TS: { name: 'Telangana', note: 'Alternate/official state code accepted alongside TG' },
  TN: { name: 'Tamil Nadu' },
  TZ: { name: 'Tamil Nadu (RoC Coimbatore)', note: 'Regional/legacy RoC code for Coimbatore jurisdiction' },
  TR: { name: 'Tripura' },
  UP: { name: 'Uttar Pradesh' },
  UK: { name: 'Uttarakhand', note: 'Alternate code accepted alongside UT and UR' },
  UR: { name: 'Uttarakhand', note: 'Historical/alternate MCA code accepted alongside UT and UK' },
  UT: { name: 'Uttarakhand', note: 'Standard MCA code accepted alongside UR and UK' },
  WB: { name: 'West Bengal' },
};

/**
 * Unverified legacy abbreviations sometimes seen in non-MCA tax/VAT lists.
 * Still treated as invalid CIN state codes, but surfaced with a helpful hint.
 */
export const LEGACY_STATE_HINTS: Readonly<Record<string, string>> = {
  UA: 'UA (Uttaranchal) is not in the standard CIN list; Uttarakhand CINs use UT, UR, or UK.',
  BH: 'BH is not a standard CIN state code; Bihar CINs use BR.',
  MI: 'MI is not a standard CIN state code; Mizoram CINs use MZ.',
  ME: 'ME is not a standard CIN state code; Meghalaya CINs use ML.',
  MR: 'MR is not a standard CIN state code; Maharashtra CINs use MH (or PN for Pune RoC).',
};

/**
 * All 12 verified MCA company classification codes for positions 13-15 of a CIN.
 */
export const COMPANY_TYPES: Readonly<Record<string, CompanyTypeInfo>> = {
  PLC: {
    label: 'Public Limited Company',
    description: 'Public company limited by shares',
  },
  PTC: {
    label: 'Private Limited Company',
    description: 'Private company limited by shares',
  },
  OPC: {
    label: 'One Person Company',
    description: 'Private company with a single member (Companies Act, 2013)',
  },
  GOI: {
    label: 'Central Government Company',
    description: 'Company owned or controlled by the Government of India',
  },
  SGC: {
    label: 'State Government Company',
    description: 'Company owned or controlled by a State Government',
  },
  NPL: {
    label: 'Not-for-Profit License Company (Section 8)',
    description: 'Licensed non-profit company (formerly Section 25)',
  },
  FTC: {
    label: 'Subsidiary of a Foreign Company (Private Limited)',
    description: 'Indian private subsidiary of a foreign body corporate',
  },
  FLC: {
    label: 'Financial Lease Company (Public Limited)',
    description: 'Financial Lease Company as Public Limited',
    note: 'Sources disagree: majority compliance portals define FLC as Financial Lease Company (Public Limited), while some secondary registries cite it as Public Subsidiary of a Foreign Company.',
  },
  GAP: {
    label: 'General Association — Public (Limited by Guarantee)',
    description: 'Public company limited by guarantee formed as a general association',
  },
  GAT: {
    label: 'General Association — Private (Limited by Guarantee)',
    description: 'Private company limited by guarantee formed as a general association',
  },
  ULL: {
    label: 'Public Limited Company with Unlimited Liability',
    description: 'Public company where member liability is unlimited',
  },
  ULT: {
    label: 'Private Limited Company with Unlimited Liability',
    description: 'Private company where member liability is unlimited',
  },
};
