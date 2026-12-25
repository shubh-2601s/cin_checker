const LETTER_TO_DIGIT_MAP: Readonly<Record<string, string>> = {
  O: '0',
  Q: '0',
  I: '1',
  L: '1',
  Z: '2',
  S: '5',
  B: '8',
};

const DIGIT_TO_LETTER_MAP: Readonly<Record<string, string>> = {
  '0': 'O',
  '1': 'I or L',
  '2': 'Z',
  '5': 'S',
  '8': 'B',
};

const LETTER_NAMES: Readonly<Record<string, string>> = {
  '0': 'a zero',
  '1': 'a 1',
  '2': 'a 2',
  '5': 'a 5',
  '8': 'an 8',
};

/**
 * Generates plain-language OCR hints when letters appear inside a numeric segment.
 */
export function getDigitConfusionHint(value: string): string | undefined {
  const hints: string[] = [];
  const seen = new Set<string>();

  for (const ch of value) {
    const replacement = LETTER_TO_DIGIT_MAP[ch];
    if (replacement && !seen.has(ch)) {
      seen.add(ch);
      const targetWord = LETTER_NAMES[replacement] ?? replacement;
      hints.push(`The letter ${ch} may be ${targetWord}.`);
    }
  }

  return hints.length > 0 ? hints.join(' ') : undefined;
}

/**
 * Generates plain-language OCR hints when digits appear inside an alphabetic segment.
 */
export function getLetterConfusionHint(value: string): string | undefined {
  const hints: string[] = [];
  const seen = new Set<string>();

  for (const ch of value) {
    const replacement = DIGIT_TO_LETTER_MAP[ch];
    if (replacement && !seen.has(ch)) {
      seen.add(ch);
      hints.push(`The digit ${ch} may be the letter ${replacement}.`);
    }
  }

  return hints.length > 0 ? hints.join(' ') : undefined;
}
