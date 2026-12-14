import { describe, expect, test } from 'vitest';

import {
  meaningIdentityKey,
  normalizeLemma,
  normalizeText,
  normalizeWhitespace,
  phraseIdentityKey,
} from '../normalize';

describe('normalizeWhitespace', () => {
  test('trims and collapses runs of whitespace', () => {
    expect(normalizeWhitespace('  open \t the\n\nfile  ')).toBe('open the file');
  });

  test('keeps the text intact when there is nothing to normalize', () => {
    expect(normalizeWhitespace('open the file')).toBe('open the file');
  });
});

describe('normalizeLemma', () => {
  test('is case and whitespace insensitive', () => {
    expect(normalizeLemma('  Run ')).toBe('run');
    expect(normalizeLemma('RUN')).toBe('run');
  });

  test('keeps sentence punctuation, it is part of the lemma', () => {
    expect(normalizeLemma('run.')).toBe('run.');
  });
});

describe('normalizeText', () => {
  test('is case and whitespace insensitive', () => {
    expect(normalizeText('  Open\tTHE file ')).toBe('open the file');
  });

  test('drops a trailing period', () => {
    expect(normalizeText('Open the file.')).toBe('open the file');
    expect(normalizeText('Open the file .')).toBe('open the file');
  });

  test('drops a trailing ellipsis', () => {
    expect(normalizeText('Open the file…')).toBe('open the file');
    expect(normalizeText('Open the file...')).toBe('open the file');
  });

  test('keeps question and exclamation marks, they change the sentence', () => {
    expect(normalizeText('Open the file?')).toBe('open the file?');
    expect(normalizeText('Open the file!')).toBe('open the file!');
  });

  test('keeps a period inside the sentence', () => {
    expect(normalizeText('Open it. Then read.')).toBe('open it. then read');
  });

  test('does not strip a period from the middle of the last word', () => {
    expect(normalizeText('Version 1.2')).toBe('version 1.2');
  });
});

describe('identity keys', () => {
  test('meaning key ignores case and extra whitespace', () => {
    expect(meaningIdentityKey({ lemma: ' Run ', pos: 'verb' }))
      .toBe(meaningIdentityKey({ lemma: 'run', pos: 'verb' }));
  });

  test('meaning key separates parts of speech', () => {
    expect(meaningIdentityKey({ lemma: 'run', pos: 'verb' }))
      .not.toBe(meaningIdentityKey({ lemma: 'run', pos: 'noun' }));
  });

  test('meaning key keeps different lemmas apart', () => {
    expect(meaningIdentityKey({ lemma: 'run', pos: 'verb' }))
      .not.toBe(meaningIdentityKey({ lemma: 'walk', pos: 'verb' }));
  });

  test('phrase key is the normalized text', () => {
    expect(phraseIdentityKey(' Open the file. ')).toBe(normalizeText(' Open the file. '));
  });
});
