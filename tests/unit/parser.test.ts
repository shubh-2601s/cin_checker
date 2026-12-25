import { describe, expect, it } from 'vitest';
import {
  COMPANY_TYPES,
  NOT_PART_OF_LLPIN,
  STATE_CODES,
  parseBatch,
  parseSingleLine,
} from '../../lib';

const TEST_YEAR = 2026;

describe('parseSingleLine - CIN rules', () => {
  it('validates the canonical example L17110MH1973PLC019786', () => {
    const res = parseSingleLine('L17110MH1973PLC019786', 1, TEST_YEAR);
    expect(res.kind).toBe('CIN');
    expect(res.status).toBe('valid');
    expect(res.faults).toEqual([]);
    expect(res.warnings).toEqual([]);
    expect(res.segments).toHaveLength(6);
    expect(res.decoded).toEqual({
      listingStatus: 'Listed (on a recognized stock exchange)',
      nicCode: '17110',
      stateOrRoc: 'Maharashtra (MH)',
      yearOfIncorporation: '1973',
      companyType: 'Public Limited Company (PLC)',
      registrationNumber: '019786',
    });
  });

  it('accepts every verified company type code', () => {
    for (const code of Object.keys(COMPANY_TYPES)) {
      const prefix = code === 'PTC' || code === 'OPC' ? 'U' : 'U';
      const cin = `${prefix}62013MH2020${code}123456`;
      const res = parseSingleLine(cin, 1, TEST_YEAR);
      expect(res.status).toBe('valid');
      expect(res.kind).toBe('CIN');
      expect(res.decoded?.companyType).toContain(code);
    }
  });

  it('includes the source-disagreement note on FLC', () => {
    const res = parseSingleLine('U65910MH1995FLC089012', 1, TEST_YEAR);
    expect(res.status).toBe('valid');
    const typeSeg = res.segments?.find((s) => s.key === 'companyType');
    expect(typeSeg?.note).toContain('Sources disagree');
  });

  it('explains GAP and GAT clearly as General Association limited by guarantee', () => {
    const gap = parseSingleLine('U91110DL1992GAP048123', 1, TEST_YEAR);
    const gat = parseSingleLine('U91990TN2005GAT056789', 1, TEST_YEAR);
    expect(gap.status).toBe('valid');
    expect(gat.status).toBe('valid');
    expect(gap.decoded?.companyType).toContain('General Association — Public (Limited by Guarantee)');
    expect(gat.decoded?.companyType).toContain('General Association — Private (Limited by Guarantee)');
  });

  it('accepts every one of the 45 verified state and RoC codes', () => {
    const codes = Object.keys(STATE_CODES);
    expect(codes.length).toBe(45);
    for (const state of codes) {
      const cin = `U72900${state}2020PTC123456`;
      const res = parseSingleLine(cin, 1, TEST_YEAR);
      expect(res.status).toBe('valid');
      expect(res.decoded?.stateOrRoc).toContain(`(${state})`);
    }
  });

  it('accepts unknown 5-digit NIC codes and year boundaries 1850..currentYear', () => {
    expect(parseSingleLine('U99999MH1850PLC000001', 1, TEST_YEAR).status).toBe('valid');
    expect(parseSingleLine('U00000DL2026PTC999999', 1, TEST_YEAR).status).toBe('valid');
    expect(parseSingleLine('U00000DL1849PTC999999', 1, TEST_YEAR).status).toBe('invalid');
    expect(parseSingleLine('U00000DL2027PTC999999', 1, TEST_YEAR).status).toBe('invalid');
  });

  it('treats L with PTC or OPC as a warning, not an error', () => {
    const ptc = parseSingleLine('L72900MH2020PTC123456', 1, TEST_YEAR);
    expect(ptc.status).toBe('warning');
    expect(ptc.faults).toEqual([]);
    expect(ptc.warnings).toHaveLength(1);
    expect(ptc.warnings[0]?.code).toBe('LISTED_PRIVATE_OR_OPC');

    const opc = parseSingleLine('L72900KA2021OPC123456', 1, TEST_YEAR);
    expect(opc.status).toBe('warning');
    expect(opc.warnings).toHaveLength(1);

    // Warning must not mask a real segment fault
    const badPtc = parseSingleLine('L72900XX2020PTC123456', 1, TEST_YEAR);
    expect(badPtc.status).toBe('invalid');
    expect(badPtc.faults).toHaveLength(1);
    expect(badPtc.warnings).toHaveLength(1);
  });

  it('reports ALL faults on a multi-fault 21-char CIN instead of stopping at the first', () => {
    const res = parseSingleLine('X1711ZXX19O3XYZ01978A', 1, TEST_YEAR);
    expect(res.status).toBe('invalid');
    expect(res.kind).toBe('CIN');
    expect(res.faults).toHaveLength(6);

    const yearFault = res.faults.find((f) => f.segmentKey === 'year');
    expect(yearFault?.message).toContain('Characters 9–12 should be a year, found 19O3.');
    expect(yearFault?.message).toContain('The letter O may be a zero.');

    const nicFault = res.faults.find((f) => f.segmentKey === 'nicCode');
    expect(nicFault?.message).toContain('The letter Z may be a 2.');

    expect(res.segments?.every((s) => !s.isValid)).toBe(true);
  });

  it('provides helpful legacy hint for UA/BH state codes while rejecting them', () => {
    const res = parseSingleLine('U72900UA2020PTC123456', 1, TEST_YEAR);
    expect(res.status).toBe('invalid');
    expect(res.faults[0]?.message).toContain('Uttarakhand CINs use UT, UR, or UK');
  });

  it('reports exact length found vs expected for wrong-length inputs', () => {
    const shortCin = parseSingleLine('U62013MH2023PTC41157', 1, TEST_YEAR);
    expect(shortCin.status).toBe('invalid');
    expect(shortCin.faults[0]?.message).toContain('Found 20 characters; expected 21 characters for a CIN');
    expect(shortCin.faults[1]?.message).toContain('5 digits instead of 6');

    const spaced = parseSingleLine('L17110 MH 1973 PLC 019786', 1, TEST_YEAR);
    expect(spaced.status).toBe('invalid');
    expect(spaced.faults.some((f) => f.message.includes('Contains internal spaces'))).toBe(true);
  });
});

describe('parseSingleLine - LLPIN & Lookalikes', () => {
  it('validates LLPIN and marks state, year, listing, and NIC as Not part of an LLPIN', () => {
    const res = parseSingleLine('AAB-1234', 1, TEST_YEAR);
    expect(res.kind).toBe('LLPIN');
    expect(res.status).toBe('valid');
    expect(res.decoded).toEqual({
      listingStatus: NOT_PART_OF_LLPIN,
      nicCode: NOT_PART_OF_LLPIN,
      stateOrRoc: NOT_PART_OF_LLPIN,
      yearOfIncorporation: NOT_PART_OF_LLPIN,
      companyType: 'Limited Liability Partnership (LLPIN)',
      registrationNumber: 'AAB-1234',
    });
  });

  it('flags AAA1234 as missing hyphen and suggests corrected form AAA-1234', () => {
    const res = parseSingleLine('AAA1234', 1, TEST_YEAR);
    expect(res.kind).toBe('LLPIN');
    expect(res.status).toBe('invalid');
    expect(res.suggestedFix).toBe('AAA-1234');
    expect(res.faults[0]?.message).toContain('Missing hyphen in LLPIN');
    expect(res.faults[0]?.message).toContain('AAA-1234');
  });

  it('reports all faults on malformed hyphenated 8-char LLPIN', () => {
    const res = parseSingleLine('A1B-12O4', 1, TEST_YEAR);
    expect(res.kind).toBe('LLPIN');
    expect(res.status).toBe('invalid');
    expect(res.faults).toHaveLength(2);
    expect(res.faults[0]?.message).toContain('The digit 1 may be the letter I or L.');
    expect(res.faults[1]?.message).toContain('The letter O may be a zero.');
  });

  it('recognizes PAN, GSTIN, and FCRN lookalikes instead of generic invalid', () => {
    const pan = parseSingleLine('AABCF1234D', 1, TEST_YEAR);
    expect(pan.status).toBe('invalid');
    expect(pan.lookalike?.kind).toBe('PAN');
    expect(pan.faults[0]?.message).toContain('Looks like a PAN');

    const gstin = parseSingleLine('27AABCF1234D1Z5', 1, TEST_YEAR);
    expect(gstin.status).toBe('invalid');
    expect(gstin.lookalike?.kind).toBe('GSTIN');
    expect(gstin.faults[0]?.message).toContain('Looks like a GSTIN');

    const fcrn = parseSingleLine('F04662', 1, TEST_YEAR);
    expect(fcrn.status).toBe('invalid');
    expect(fcrn.lookalike?.kind).toBe('FCRN');
    expect(fcrn.faults[0]?.message).toContain('Looks like an FCRN');

    const fcrnHyphen = parseSingleLine('F-0123456', 1, TEST_YEAR);
    expect(fcrnHyphen.status).toBe('invalid');
    expect(fcrnHyphen.lookalike?.kind).toBe('FCRN');
  });

  it('handles lines that become empty after stripping quotes or punctuation', () => {
    const emptyQuotes = parseSingleLine('"",', 1, TEST_YEAR);
    expect(emptyQuotes.status).toBe('invalid');
    expect(emptyQuotes.faults[0]?.message).toContain('No identifier found');
  });
});

describe('parseBatch - line numbers, duplicates, and 10,000 limit', () => {
  it('skips blank lines while preserving original 1-indexed line numbers and flags duplicates', () => {
    const input = [
      '',
      '  "l17110mh1973plc019786", ',
      '   ',
      'AAB-1234',
      'L17110MH1973PLC019786',
      'L72900MH2020PTC123456',
      'HELLO',
    ].join('\n');

    const batch = parseBatch(input, { currentYear: TEST_YEAR });
    expect(batch.summary.totalRawLines).toBe(7);
    expect(batch.summary.nonBlankLines).toBe(5);
    expect(batch.summary.processedLines).toBe(5);
    expect(batch.summary.validCount).toBe(3);
    expect(batch.summary.warningCount).toBe(1);
    expect(batch.summary.invalidCount).toBe(1);
    expect(batch.summary.duplicateCount).toBe(1);

    expect(batch.results.map((r) => r.lineNumber)).toEqual([2, 4, 5, 6, 7]);
    expect(batch.results[0]?.duplicateOfLine).toBeNull();
    expect(batch.results[2]?.duplicateOfLine).toBe(2);
  });

  it('caps processing at 10,000 non-blank lines and reports skipped count', () => {
    const lines = Array.from({ length: 10_005 }, (_, idx) => {
      const reg = String(idx).padStart(6, '0');
      return `U62013MH2023PTC${reg}`;
    });
    const batch = parseBatch(lines.join('\n'), { currentYear: TEST_YEAR });

    expect(batch.summary.nonBlankLines).toBe(10_005);
    expect(batch.summary.processedLines).toBe(10_000);
    expect(batch.summary.skippedOverLimit).toBe(5);
    expect(batch.summary.limitApplied).toBe(true);
    expect(batch.results).toHaveLength(10_000);
    expect(batch.results[9_999]?.lineNumber).toBe(10_000);
  });
});
