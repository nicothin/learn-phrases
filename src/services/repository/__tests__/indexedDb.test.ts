import { beforeEach, describe, expect, test } from 'vitest';
import { DomainError } from '../../../domain/errors';
import { closeDB } from '../../db/connection';
import { createIndexedDbRepository } from '../indexedDb';
import { makeImportPlan, makeMeaning, makePhrase } from '../../../test/factories';

const DB_NAME = 'lp4';

const deleteDatabase = () => new Promise<void>((resolve, reject) => {
  const request = indexedDB.deleteDatabase(DB_NAME);

  request.onsuccess = () => resolve();
  request.onerror = () => reject(request.error);
});

const seed = async (repository: ReturnType<typeof createIndexedDbRepository>) => {
  const phrase = makePhrase({ id: 'p1' });
  const meaning = makeMeaning({ id: 'm1', exampleIds: ['p1'], lastShowTimestamp: 111 });

  await repository.createPhrase(phrase, { id: phrase.id });
  await repository.createMeaning(meaning, { id: meaning.id });

  return { phrase, meaning };
};

describe('IndexedDB repository', () => {
  beforeEach(async () => {
    await closeDB();
    await deleteDatabase();
  });

  test('patch merges fields and preserves omitted scheduling data', async () => {
    const repository = createIndexedDbRepository();

    await seed(repository);

    const updated = await repository.patchMeaning('m1', { translation: 'новый перевод' });

    expect(updated.translation).toBe('новый перевод');
    expect(updated.lastShowTimestamp).toBe(111);
    expect(updated.exampleIds).toEqual(['p1']);
  });

  test('create and patch filter exampleIds to existing phrases', async () => {
    const repository = createIndexedDbRepository();
    const phrase = makePhrase({ id: 'p1' });

    await repository.createPhrase(phrase, { id: phrase.id });

    const created = await repository.createMeaning(
      makeMeaning({ id: 'm1', exampleIds: ['p1', 'missing'] }),
      { id: 'm1' },
    );
    const patched = await repository.patchMeaning('m1', { exampleIds: ['p1', 'missing'] });

    expect(created.exampleIds).toEqual(['p1']);
    expect(patched.exampleIds).toEqual(['p1']);
  });

  test('evaluate writes the meaning and phrase in one transaction', async () => {
    const repository = createIndexedDbRepository();

    await seed(repository);

    const { meaning, phrase } = await repository.evaluate({
      meaningId: 'm1',
      phraseId: 'p1',
      result: 'correct',
      now: 5_000,
    });

    expect(meaning.knowledgeLvl).toBe(2);
    expect(meaning.lastShowTimestamp).toBe(5_000);
    expect(phrase.lastShownTimestamp).toBe(5_000);
  });

  test('T12: deleting a phrase unlinks it from meanings in the same transaction', async () => {
    const repository = createIndexedDbRepository();

    await seed(repository);

    await repository.deletePhrase('p1');

    const meaning = await repository.getMeaningById('m1');

    expect(meaning?.exampleIds).toEqual([]);
    expect(await repository.getPhraseById('p1')).toBeUndefined();
  });

  test('T11: failed import aborts the transaction', async () => {
    const repository = createIndexedDbRepository();

    await seed(repository);

    const plan = makeImportPlan({
      phrasesToCreate: [makePhrase({ id: 'new-phrase' })],
      meaningsToPatch: [{ id: 'missing', patch: { translation: 'x' } }],
    });

    await expect(repository.applyImport(plan)).rejects.toBeInstanceOf(DomainError);
    expect(await repository.getPhraseById('new-phrase')).toBeUndefined();
    expect((await repository.getMeaningById('m1'))?.translation).toBe('бегать');
  });

  test('T10: parallel translation patch and evaluation keep both changes', async () => {
    const repository = createIndexedDbRepository();

    await seed(repository);

    await Promise.all([
      repository.patchMeaning('m1', { translation: 'новый перевод' }),
      repository.evaluate({ meaningId: 'm1', phraseId: 'p1', result: 'incorrect', now: 7_000 }),
    ]);

    const meaning = await repository.getMeaningById('m1');
    const phrase = await repository.getPhraseById('p1');

    expect(meaning?.translation).toBe('новый перевод');
    expect(meaning?.knowledgeLvl).toBe(1);
    expect(meaning?.lastShowTimestamp).toBe(7_000);
    expect(phrase?.lastShownTimestamp).toBe(7_000);
  });
});
