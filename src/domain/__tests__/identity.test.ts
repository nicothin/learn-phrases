import { describe, expect, test } from 'vitest';

import { findMeaningIdentityConflict, findPhraseIdentityConflict } from '../identity';
import { makeMeaning, makePhrase } from '../../test/factories';

describe('findMeaningIdentityConflict', () => {
  const meanings = [
    makeMeaning({ id: 'm1', lemma: 'Run', pos: 'verb' }),
    makeMeaning({ id: 'm2', lemma: 'run', pos: 'noun' }),
  ];

  test('finds a meaning that differs only in case and whitespace', () => {
    const conflict = findMeaningIdentityConflict({
      meanings,
      lemma: '  RUN ',
      pos: 'verb',
    });

    expect(conflict?.id).toBe('m1');
  });

  test('does not cross parts of speech', () => {
    const conflict = findMeaningIdentityConflict({
      meanings,
      lemma: 'run',
      pos: 'adjective',
    });

    expect(conflict).toBeUndefined();
  });

  test('skips the excluded id', () => {
    const conflict = findMeaningIdentityConflict({
      meanings,
      lemma: 'run',
      pos: 'verb',
      excludeId: 'm1',
    });

    expect(conflict).toBeUndefined();
  });
});

describe('findPhraseIdentityConflict', () => {
  const phrases = [
    makePhrase({ id: 'p1', text: 'Open the file.' }),
    makePhrase({ id: 'p2', text: 'Is it open?' }),
  ];

  test('treats a trailing period as the same phrase', () => {
    const conflict = findPhraseIdentityConflict({ phrases, text: ' open the FILE ' });

    expect(conflict?.id).toBe('p1');
  });

  test('keeps question marks distinct', () => {
    const conflict = findPhraseIdentityConflict({ phrases, text: 'Is it open' });

    expect(conflict).toBeUndefined();
  });

  test('skips the excluded id', () => {
    const conflict = findPhraseIdentityConflict({
      phrases,
      text: 'Open the file',
      excludeId: 'p1',
    });

    expect(conflict).toBeUndefined();
  });
});
