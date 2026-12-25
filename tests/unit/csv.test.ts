import { describe, expect, it } from 'vitest';
import { escapeCsvCell, parseBatch, resultsToCsv } from '../../lib';

describe('CSV formula escaping and export', () => {
  it('prefixes spreadsheet formula triggers (=, +, -, @, tab, CR) with a single quote', () => {
    expect(escapeCsvCell('=HYPERLINK("http://evil.com","click")')).toBe(
      `"'=HYPERLINK(""http://evil.com"",""click"")"`
    );
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('-cmd|calc')).toBe(`"'-cmd|calc"`);
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe(`"'@SUM(A1:A2)"`);
    expect(escapeCsvCell('\t123')).toBe(`"'\t123"`);
    expect(escapeCsvCell('\r123')).toBe(`"'\r123"`);
  });

  it('produces formula-safe CSV rows from parsed batch output', () => {
    const batch = parseBatch('=CMD()\nL17110MH1973PLC019786', { currentYear: 2026 });
    const csv = resultsToCsv(batch.results);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain(`"'=CMD()"`);
    expect(lines[2]).toContain('L17110MH1973PLC019786');
  });
});
