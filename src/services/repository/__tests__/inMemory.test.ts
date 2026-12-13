import { describe, expect, test } from 'vitest';
import { DomainError } from '../../../domain/errors';
import { IMPORT_ERROR_CODE, planImport } from '../../../domain/import';
import type { ParsedMeaning } from '../../../domain/import';
import { createInMemoryRepository } from '../inMemory';
import { makeImportPlan, makeMeaning, makePhrase } from '../../../test/factories';

const makeEntry = (overrides: Partial<ParsedMeaning> = {}): ParsedMeaning => ({
  lemma: 'run',
  translation: 'бегать',
  pos: 'verb',
  cefrLevel: 'A1',
  examples: [{ text: 'I run every day', translation: 'Я бегу каждый день' }],
  ...overrides,
});

describe('in-memory repository', () => {
  test('T10: translation patch and evaluation do not overwrite each other', async () => {
    const phrase = makePhrase({ id: 'p1' });
    const meaning = makeMeaning({ id: 'm1', exampleIds: ['p1'] });
    const repository = createInMemoryRepository({ meanings: [meaning], phrases: [phrase] });

    await Promise.all([
      repository.patchMeaning('m1', { translation: 'новый перевод' }),
      repository.evaluate({ meaningId: 'm1', phraseId: 'p1', result: 'correct', now: 5_000 }),
    ]);

    const updatedMeaning = await repository.getMeaningById('m1');
    const updatedPhrase = await repository.getPhraseById('p1');

    expect(updatedMeaning?.translation).toBe('новый перевод');
    expect(updatedMeaning?.knowledgeLvl).toBe(2);
    expect(updatedMeaning?.lastShowTimestamp).toBe(5_000);
    expect(updatedPhrase?.lastShownTimestamp).toBe(5_000);
  });

  test('T11: a failed import leaves the repository untouched', async () => {
    const phrase = makePhrase({ id: 'p1' });
    const meaning = makeMeaning({ id: 'm1', exampleIds: ['p1'] });
    const repository = createInMemoryRepository({ meanings: [meaning], phrases: [phrase] });
    const plan = makeImportPlan({
      phrasesToCreate: [makePhrase({ id: 'new-phrase' })],
      meaningsToPatch: [{ id: 'missing', patch: { translation: 'x' } }],
    });

    await expect(repository.applyImport(plan)).rejects.toBeInstanceOf(DomainError);
    expect(await repository.getPhraseById('new-phrase')).toBeUndefined();
    expect((await repository.getAllMeanings())[0]!.translation).toBe('бегать');
  });

  test('T12: deleting a phrase removes its id from every meaning', async () => {
    const first = makePhrase({ id: 'p1' });
    const second = makePhrase({ id: 'p2' });
    const meaning = makeMeaning({ id: 'm1', exampleIds: ['p1', 'p2'] });
    const repository = createInMemoryRepository({
      meanings: [meaning],
      phrases: [first, second],
    });

    await repository.deletePhrase('p1');

    const updated = await repository.getMeaningById('m1');

    expect(updated?.exampleIds).toEqual(['p2']);
    expect(await repository.getPhraseById('p1')).toBeUndefined();
  });

  test('T16: partial import returns structured errors and applies valid data', async () => {
    const repository = createInMemoryRepository();
    const plan = planImport({
      entries: [
        makeEntry(),
        makeEntry({ lemma: 'walk', examples: [] }),
      ],
      currentMeanings: [],
      currentPhrases: [],
      createId: () => 'generated',
      now: 100,
    });
    const result = await repository.applyImport(plan);
    const meanings = await repository.getAllMeanings();

    expect(result.created).toBe(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject({
      code: IMPORT_ERROR_CODE.VALIDATION,
      blockIndex: 1,
    });
    expect(meanings).toHaveLength(1);
    expect(meanings[0]!.lemma).toBe('run');
  });
});
