import type { Meaning } from '../types';

const WHITESPACE = /\s+/g;
// Trailing sentence punctuation that does not change the meaning of an example.
const TRAILING_SENTENCE_MARK = /[\s]*(?:\.|…)+$/u;

export const normalizeWhitespace = (value: string): string => (
  value.trim().replace(WHITESPACE, ' ')
);

/** Case-insensitive, whitespace-insensitive form used to compare lemmas. */
export const normalizeLemma = (value: string): string => (
  normalizeWhitespace(value).toLowerCase()
);

/**
 * Identity form for example phrases. A trailing `.` or `…` is dropped so that
 * "Open the file." and "Open the file" are the same phrase. `?` and `!` stay
 * because they change the sentence.
 */
export const normalizeText = (value: string): string => (
  normalizeWhitespace(value)
    .toLowerCase()
    .replace(TRAILING_SENTENCE_MARK, '')
    .trim()
);

export const meaningIdentityKey = (
  meaning: Pick<Meaning, 'lemma' | 'pos'>,
): string => `${normalizeLemma(meaning.lemma)}\u0000${meaning.pos}`;

export const phraseIdentityKey = (text: string): string => normalizeText(text);
