import type { NormalizationChange, NormalizationInfo } from './types';

// Invisible zero-width and formatting characters commonly copied from PDFs/Excel/webpages
const INVISIBLE_CHAR_REGEX = /[\uFEFF\u200B-\u200D\u2060\u00AD\u034F\u061C\u180E]/g;
// Exotic Unicode spaces normalized to regular ASCII space before trimming
const UNICODE_SPACE_REGEX = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;
// Common list prefixes: "1. ", "1) ", "(1) ", "- ", "* ", "• "
const LIST_PREFIX_REGEX = /^(?:\(\d+\)|\d+[.)]|[•\-*])\s+/;

const CHANGE_LABELS: Readonly<Record<NormalizationChange, string>> = {
  removed_invisible: 'removed invisible characters',
  trimmed_whitespace: 'trimmed spaces',
  stripped_list_prefix: 'removed list numbering',
  stripped_quotes: 'removed surrounding quotes',
  stripped_trailing_punctuation: 'removed trailing comma/semicolon',
  uppercased: 'converted to uppercase',
};

function stripMatchingOrEdgeQuotes(value: string): { text: string; changed: boolean } {
  let current = value;
  let changed = false;

  // Strip balanced outer quotes (including Excel-doubled quotes like ""ABC"")
  while (
    current.length >= 2 &&
    ((current.startsWith('"') && current.endsWith('"')) ||
      (current.startsWith("'") && current.endsWith("'")) ||
      (current.startsWith('\u201C') && current.endsWith('\u201D')) ||
      (current.startsWith('\u2018') && current.endsWith('\u2019')))
  ) {
    current = current.slice(1, -1).trim();
    changed = true;
  }

  return { text: current, changed };
}

/**
 * Normalizes a single pasted line while recording every transformation applied.
 */
export function normalizeLine(raw: string): NormalizationInfo {
  const changes: NormalizationChange[] = [];
  const addChange = (change: NormalizationChange): void => {
    if (!changes.includes(change)) {
      changes.push(change);
    }
  };

  let current = raw;

  const withoutInvisible = current.replace(INVISIBLE_CHAR_REGEX, '');
  if (withoutInvisible !== current) {
    addChange('removed_invisible');
    current = withoutInvisible;
  }

  const normalizedSpaces = current.replace(UNICODE_SPACE_REGEX, ' ');
  const trimmed = normalizedSpaces.trim();
  if (trimmed !== current) {
    addChange('trimmed_whitespace');
    current = trimmed;
  }

  const prefixMatch = current.match(LIST_PREFIX_REGEX);
  if (prefixMatch) {
    const rest = current.slice(prefixMatch[0].length).trim();
    if (rest.length > 0) {
      addChange('stripped_list_prefix');
      current = rest;
    }
  }

  // Handle Excel exports like `"L17110MH1973PLC019786",` or `"L17110MH1973PLC019786,"`
  for (let pass = 0; pass < 2; pass++) {
    const withoutTrailing = current.replace(/[,;]+$/, '').trimEnd();
    if (withoutTrailing !== current) {
      addChange('stripped_trailing_punctuation');
      current = withoutTrailing;
    }

    const quoteResult = stripMatchingOrEdgeQuotes(current);
    if (quoteResult.changed) {
      addChange('stripped_quotes');
      current = quoteResult.text;
    }
  }

  const finalTrimmed = current.trim();
  if (finalTrimmed !== current) {
    addChange('trimmed_whitespace');
    current = finalTrimmed;
  }

  const uppercased = current.toUpperCase();
  if (uppercased !== current) {
    addChange('uppercased');
    current = uppercased;
  }

  const summary =
    changes.length > 0
      ? changes.map((c) => CHANGE_LABELS[c]).join(', ')
      : '';

  return {
    raw,
    normalized: current,
    wasChanged: current !== raw,
    changes,
    summary: summary ? summary.charAt(0).toUpperCase() + summary.slice(1) : '',
  };
}
