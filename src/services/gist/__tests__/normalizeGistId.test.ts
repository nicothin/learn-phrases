import { describe, expect, test } from 'vitest';

import { normalizeGistId } from '../normalizeGistId';

const GIST_ID = '0123456789abcdef0123456789abcdef';

describe('normalizeGistId', () => {
  test('keeps a raw gist id', () => {
    expect(normalizeGistId(GIST_ID)).toBe(GIST_ID);
  });

  test('trims whitespace', () => {
    expect(normalizeGistId(`  ${GIST_ID}  `)).toBe(GIST_ID);
  });

  test('extracts an id from a gist url', () => {
    expect(normalizeGistId(`https://gist.github.com/nicothin/${GIST_ID}`)).toBe(GIST_ID);
  });

  test('extracts an id from a gist url without a user', () => {
    expect(normalizeGistId(`https://gist.github.com/${GIST_ID}`)).toBe(GIST_ID);
  });

  test('ignores a trailing slash, query and hash', () => {
    expect(normalizeGistId(`https://gist.github.com/nicothin/${GIST_ID}/?file=x#file-x`)).toBe(GIST_ID);
  });

  test('returns null for an empty value', () => {
    expect(normalizeGistId('   ')).toBeNull();
  });

  test('returns null when the value is not hex', () => {
    expect(normalizeGistId('not-a-gist')).toBeNull();
  });

  test('returns null when the url has no gist id', () => {
    expect(normalizeGistId('https://gist.github.com/nicothin')).toBeNull();
  });
});
