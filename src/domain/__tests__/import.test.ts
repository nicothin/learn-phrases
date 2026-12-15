import { describe, expect, test } from 'vitest';
import {
  checkVersionCompatibility,
  planBackupImport,
  planImport,
} from '../import';
import type { ParsedMeaning } from '../import';
import { findMeaningIdentityConflict, findPhraseIdentityConflict } from '../identity';
import { createInMemoryRepository } from '../../services/repository/createInMemoryRepository';
import { makeMeaning, makePhrase } from '../../test/factories';
import type { ExportData } from '../../types';

const makeEntry = (overrides: Partial<ParsedMeaning> = {}): ParsedMeaning => ({
  lemma: 'run',
  translation: 'бегать',
  pos: 'verb',
  cefrLevel: 'A1',
  examples: [{ text: 'I run every day.', translation: 'Я бегу каждый день' }],
  ...overrides,
});

const makeIdGenerator = () => {
  let index = 0;

  return () => {
    index += 1;

    return `generated-${index}`;
  };
};

describe('import planning', () => {
  test('T7: repeated text import is idempotent', async () => {
    const repository = createInMemoryRepository();
    const entries = [makeEntry()];
    const firstPlan = planImport({
      entries,
      currentMeanings: [],
      currentPhrases: [],
      createId: makeIdGenerator(),
      now: 100,
    });

    await repository.applyImport(firstPlan);

    const [meanings, phrases] = await Promise.all([
      repository.getAllMeanings(),
      repository.getAllPhrases(),
    ]);
    const secondPlan = planImport({
      entries,
      currentMeanings: meanings,
      currentPhrases: phrases,
      createId: makeIdGenerator(),
      now: 200,
    });
    const result = await repository.applyImport(secondPlan);
    const [after] = await repository.getAllMeanings();

    expect(result.created).toBe(0);
    expect(result.merged).toBe(1);
    expect(result.phrasesCreated).toBe(0);
    expect(result.phrasesReused).toBe(1);
    expect(after!.exampleIds).toEqual(meanings[0]!.exampleIds);
    expect(await repository.getAllPhrases()).toHaveLength(1);
  });

  test('T8: meanings-only backup keeps links to phrases already in the database', async () => {
    const existingPhrase = makePhrase({ id: 'p1', text: 'I run every day' });
    const repository = createInMemoryRepository({ phrases: [existingPhrase] });
    const meaning = makeMeaning({ id: 'm1', exampleIds: ['p1'] });
    const data: ExportData = {
      meta: { version: '4.1.1', kind: 'backup' },
      meanings: [meaning],
      phrases: [],
    };

    const plan = planBackupImport({
      data,
      currentMeanings: [],
      currentPhrases: [existingPhrase],
    });

    await repository.applyImport(plan);

    const [restored] = await repository.getAllMeanings();

    expect(restored!.id).toBe('m1');
    expect(restored!.exampleIds).toEqual(['p1']);
  });

  test('T9: duplicate lemma and pos inside one batch merge into one meaning', async () => {
    const entries = [
      makeEntry({ examples: [{ text: 'I run.', translation: 'Я бегу.' }] }),
      makeEntry({
        translation: 'бежать',
        examples: [{ text: 'He runs.', translation: 'Он бежит.' }],
      }),
    ];
    const plan = planImport({
      entries,
      currentMeanings: [],
      currentPhrases: [],
      createId: makeIdGenerator(),
      now: 100,
    });

    expect(plan.meaningsToCreate).toHaveLength(1);
    expect(plan.meaningsToPatch).toHaveLength(1);
    expect(plan.phrasesToCreate).toHaveLength(2);

    const repository = createInMemoryRepository();
    await repository.applyImport(plan);

    const meanings = await repository.getAllMeanings();
    const phrases = await repository.getAllPhrases();

    expect(meanings).toHaveLength(1);
    expect(meanings[0]!.exampleIds).toHaveLength(2);
    expect(phrases).toHaveLength(2);
  });

  test('T15: incompatible major version is rejected, missing version warns', () => {
    expect(checkVersionCompatibility({ fileVersion: '5.0.0', currentVersion: '4.1.1' })).toEqual({
      ok: false,
      message: expect.stringContaining('Incompatible'),
    });
    expect(checkVersionCompatibility({ fileVersion: '4.9.0', currentVersion: '4.1.1' }).ok).toBe(true);

    const missing = checkVersionCompatibility({ fileVersion: '', currentVersion: '4.1.1' });

    expect(missing.ok).toBe(true);
    expect(missing.message).toBeTruthy();
  });

  test('T17: same phrase text reuses the record and keeps the existing translation', async () => {
    const existingPhrase = makePhrase({
      id: 'p1',
      text: 'Open the file.',
      translation: 'Открой файл',
    });
    const repository = createInMemoryRepository({ phrases: [existingPhrase] });
    const plan = planImport({
      entries: [makeEntry({
        lemma: 'open',
        translation: 'открыть',
        examples: [{ text: 'open the file', translation: 'Открыть файл' }],
      })],
      currentMeanings: [],
      currentPhrases: [existingPhrase],
      createId: makeIdGenerator(),
      now: 100,
    });

    expect(plan.phrasesToCreate).toHaveLength(0);
    expect(plan.stats.phrasesReused).toBe(1);
    expect(plan.stats.translationConflicts).toBe(1);
    expect(plan.meaningsToCreate[0]!.exampleIds).toEqual(['p1']);

    await repository.applyImport(plan);

    const [phrase] = await repository.getAllPhrases();

    expect(phrase!.translation).toBe('Открой файл');
  });

  test('T18: manual identity collisions are detected', () => {
    const meaning = makeMeaning({ id: 'm1', lemma: 'run', pos: 'verb' });
    const phrase = makePhrase({ id: 'p1', text: 'Open the file.' });

    expect(findMeaningIdentityConflict({
      meanings: [meaning],
      lemma: '  RUN ',
      pos: 'verb',
    })).toBe(meaning);
    expect(findMeaningIdentityConflict({
      meanings: [meaning],
      lemma: 'run',
      pos: 'verb',
      excludeId: 'm1',
    })).toBeUndefined();
    expect(findMeaningIdentityConflict({
      meanings: [meaning],
      lemma: 'run',
      pos: 'noun',
    })).toBeUndefined();

    expect(findPhraseIdentityConflict({
      phrases: [phrase],
      text: 'open the file',
    })).toBe(phrase);
    expect(findPhraseIdentityConflict({
      phrases: [phrase],
      text: 'open the file',
      excludeId: 'p1',
    })).toBeUndefined();
    expect(findPhraseIdentityConflict({
      phrases: [phrase],
      text: 'Open the file?',
    })).toBeUndefined();
  });
});
