import type { ParsedLineResult } from './types';

const FORMULA_TRIGGER_REGEX = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV cell safely, neutralizing spreadsheet formula injection
 * (=, +, -, @, tab, CR) by prefixing a single quote before CSV-quoting.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = FORMULA_TRIGGER_REGEX.test(raw) ? `'${raw}` : raw;
  const escaped = formulaSafe.replace(/"/g, '""');

  if (/[",\r\n]/.test(escaped) || formulaSafe !== raw) {
    return `"${escaped}"`;
  }

  return escaped;
}

const CSV_HEADERS = [
  'Line',
  'Raw Input',
  'Normalized ID',
  'Identifier Type',
  'Status',
  'Duplicate Of Line',
  'Listing Status',
  'NIC Code',
  'State or RoC',
  'Year of Incorporation',
  'Company Type',
  'Registration Number',
  'Warnings',
  'Faults',
  'Normalization Notes',
];

/**
 * Converts parsed batch results into a formula-safe CSV string.
 */
export function resultsToCsv(results: ParsedLineResult[]): string {
  const lines = [CSV_HEADERS.map(escapeCsvCell).join(',')];

  for (const row of results) {
    const cells = [
      row.lineNumber,
      row.raw,
      row.normalized,
      row.kind,
      row.status,
      row.duplicateOfLine ?? '',
      row.decoded?.listingStatus ?? '',
      row.decoded?.nicCode ?? '',
      row.decoded?.stateOrRoc ?? '',
      row.decoded?.yearOfIncorporation ?? '',
      row.decoded?.companyType ?? '',
      row.decoded?.registrationNumber ?? '',
      row.warnings.map((w) => w.message).join(' | '),
      row.faults.map((f) => f.message).join(' | '),
      row.normalization.summary,
    ];
    lines.push(cells.map(escapeCsvCell).join(','));
  }

  return lines.join('\r\n');
}
