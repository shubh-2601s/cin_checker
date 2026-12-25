import { describe, expect, it } from 'vitest';
import { normalizeLine } from '../../lib';

describe('normalizeLine', () => {
  it('leaves clean uppercase input unchanged', () => {
    const res = normalizeLine('L17110MH1973PLC019786');
    expect(res.normalized).toBe('L17110MH1973PLC019786');
    expect(res.wasChanged).toBe(false);
    expect(res.changes).toEqual([]);
    expect(res.summary).toBe('');
  });

  it('trims spaces, strips invisible chars, list numbering, quotes, trailing comma, and uppercases', () => {
    const res = normalizeLine('  1. "l17110mh1973plc019786",\u200B\uFEFF  ');
    expect(res.normalized).toBe('L17110MH1973PLC019786');
    expect(res.wasChanged).toBe(true);
    expect(res.changes).toContain('removed_invisible');
    expect(res.changes).toContain('trimmed_whitespace');
    expect(res.changes).toContain('stripped_list_prefix');
    expect(res.changes).toContain('stripped_trailing_punctuation');
    expect(res.changes).toContain('stripped_quotes');
    expect(res.changes).toContain('uppercased');
    expect(res.summary.length).toBeGreaterThan(0);
  });

  it('supports various list prefixes copied from Word/Slack/bullets', () => {
    expect(normalizeLine('2) aab-1234').normalized).toBe('AAB-1234');
    expect(normalizeLine('(12) aab-1234').normalized).toBe('AAB-1234');
    expect(normalizeLine('- aab-1234').normalized).toBe('AAB-1234');
    expect(normalizeLine('• aab-1234').normalized).toBe('AAB-1234');
    expect(normalizeLine("* 'aas-2513';").normalized).toBe('AAS-2513');
  });

  it('normalizes non-breaking spaces and smart quotes', () => {
    const res = normalizeLine('\u00A0\u201CL17110MH1973PLC019786\u201D,\u00A0');
    expect(res.normalized).toBe('L17110MH1973PLC019786');
    expect(res.wasChanged).toBe(true);
  });

  it('does not strip a leading hyphen when it is part of a negative/formula-like string without space', () => {
    const res = normalizeLine('-1234');
    expect(res.normalized).toBe('-1234');
  });
});
