import { beforeEach, describe, expect, test } from 'vitest';

import { ERROR_CODE } from '../../../domain/constants';
import { computeEvaluation } from '../../../domain/evaluation';
import { IMPORT_ERROR_CODE } from '../../../domain/constants';
import { planImport } from '../../../domain/import';
import type { ParsedMeaning } from '../../../domain/types';
import { makeImportPlan, makeMeaning, makePhrase } from '../../../test/factories';
import type { EntityRepository } from '../types';

type RepositoryContractOptions = {
  name: string;
  createRepository: () => EntityRepository;
  /** Runs before each test, e.g. to drop an IndexedDB database. */
  reset?: () => Promise<void>;
};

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

/**
 * Behaviour every EntityRepository implementation must share.
 * Run once per backend so the adapters cannot drift apart silently.
 */
export const defineRepositoryContract = ({
  name,
  createRepository,
  reset,
}: RepositoryContractOptions): void => {
  const seed = async (repository: EntityRepository): Promise<void> => {
    await repository.createPhrase(makePhrase({ id: 'p1' }), { id: 'p1' });
    await repository.createPhrase(makePhrase({ id: 'p2' }), { id: 'p2' });
    await repository.createMeaning(
      makeMeaning({
        id: 'm1',
        exampleIds: ['p1'],
        knowledgeLvl: 3,
        showAfterTimestamp: 222,
        lastShowTimestamp: 111,
      }),
      { id: 'm1' },
    );
  };

  describe(name, () => {
    beforeEach(async () => {
      await reset?.();
    });

    test('creates a phrase and reads it back', async () => {
      const repository = createRepository();
      const phrase = makePhrase({ id: 'p1', text: 'Open the file.' });

      const created = await repository.createPhrase(phrase, { id: 'p1' });

      expect(created).toEqual(phrase);
      expect(await repository.getPhraseById('p1')).toEqual(phrase);
      expect(await repository.getAllPhrases()).toEqual([phrase]);
    });

    test('creates a meaning and links only existing phrases', async () => {
      const repository = createRepository();
      await repository.createPhrase(makePhrase({ id: 'p1' }), { id: 'p1' });

      const created = await repository.createMeaning(
        makeMeaning({ id: 'm1', exampleIds: ['p1', 'missing'] }),
        { id: 'm1' },
      );

      expect(created.exampleIds).toEqual(['p1']);
      expect(await repository.getMeaningById('m1')).toEqual(created);
      expect(await repository.getAllMeanings()).toEqual([created]);
    });

    test('patches meaning fields without dropping scheduling data', async () => {
      const repository = createRepository();
      await seed(repository);

      const patched = await repository.patchMeaning('m1', { translation: 'новый перевод' });

      expect(patched.translation).toBe('новый перевод');
      expect(patched.knowledgeLvl).toBe(3);
      expect(patched.lastShowTimestamp).toBe(111);
      expect(patched.showAfterTimestamp).toBe(222);
      expect((await repository.getMeaningById('m1'))?.translation).toBe('новый перевод');
    });

    test('filters missing phrases out of a meaning patch', async () => {
      const repository = createRepository();
      await seed(repository);

      const patched = await repository.patchMeaning('m1', { exampleIds: ['p2', 'missing'] });

      expect(patched.exampleIds).toEqual(['p2']);
    });

    test('patches phrase fields', async () => {
      const repository = createRepository();
      await seed(repository);

      const patched = await repository.patchPhrase('p1', {
        translation: 'новый перевод',
        lastShownTimestamp: 333,
      });

      expect(patched.translation).toBe('новый перевод');
      expect(patched.lastShownTimestamp).toBe(333);
      expect((await repository.getPhraseById('p1'))?.translation).toBe('новый перевод');
    });

    test('rejects patches for unknown records', async () => {
      const repository = createRepository();

      await expect(repository.patchMeaning('missing', { translation: 'x' }))
        .rejects.toMatchObject({ code: ERROR_CODE.NOT_FOUND });
      await expect(repository.patchPhrase('missing', { translation: 'x' }))
        .rejects.toMatchObject({ code: ERROR_CODE.NOT_FOUND });
    });

    test('deletes a meaning without touching its phrases', async () => {
      const repository = createRepository();
      await seed(repository);

      await repository.deleteMeaning('m1');

      expect(await repository.getMeaningById('m1')).toBeUndefined();
      expect(await repository.getPhraseById('p1')).toEqual(makePhrase({ id: 'p1' }));
    });

    test('deleting an unknown record is a no-op', async () => {
      const repository = createRepository();

      await expect(repository.deleteMeaning('missing')).resolves.toBeUndefined();
      await expect(repository.deletePhrase('missing')).resolves.toBeUndefined();
    });

    test('T12: deleting a phrase unlinks it from every meaning', async () => {
      const repository = createRepository();
      await seed(repository);
      await repository.patchMeaning('m1', { exampleIds: ['p1', 'p2'] });

      await repository.deletePhrase('p1');

      expect((await repository.getMeaningById('m1'))?.exampleIds).toEqual(['p2']);
      expect(await repository.getPhraseById('p1')).toBeUndefined();
    });

    test('T10: a parallel translation patch and evaluation keep both changes', async () => {
      const repository = createRepository();
      await seed(repository);
      const now = 5_000;

      await Promise.all([
        repository.patchMeaning('m1', { translation: 'новый перевод' }),
        repository.evaluate({ meaningId: 'm1', phraseId: 'p1', result: 'correct', now }),
      ]);

      const meaning = await repository.getMeaningById('m1');
      const phrase = await repository.getPhraseById('p1');

      expect(meaning?.translation).toBe('новый перевод');
      expect(meaning?.knowledgeLvl).toBe(4);
      expect(meaning?.lastShowTimestamp).toBe(now);
      expect(phrase?.lastShownTimestamp).toBe(now);
    });

    test('applies the domain evaluation rules', async () => {
      const repository = createRepository();
      await seed(repository);
      const before = await repository.getMeaningById('m1');
      const now = 9_000;

      const result = await repository.evaluate({
        meaningId: 'm1',
        phraseId: 'p1',
        result: 'correct',
        now,
      });
      const expected = computeEvaluation({ meaning: before!, result: 'correct', now });

      expect(result.meaning).toMatchObject(expected.meaningPatch);
      expect(result.phrase).toMatchObject(expected.phrasePatch);
      expect(await repository.getMeaningById('m1')).toEqual(result.meaning);
      expect(await repository.getPhraseById('p1')).toEqual(result.phrase);
    });

    test('rejects an evaluation when the meaning or the phrase is missing', async () => {
      const repository = createRepository();
      await seed(repository);

      await expect(repository.evaluate({
        meaningId: 'missing',
        phraseId: 'p1',
        result: 'correct',
        now: 1,
      })).rejects.toMatchObject({ code: ERROR_CODE.NOT_FOUND });

      await expect(repository.evaluate({
        meaningId: 'm1',
        phraseId: 'missing',
        result: 'correct',
        now: 1,
      })).rejects.toMatchObject({ code: ERROR_CODE.NOT_FOUND });

      expect((await repository.getMeaningById('m1'))?.knowledgeLvl).toBe(3);
    });

    test('T11: a failed import leaves the repository untouched', async () => {
      const repository = createRepository();
      await seed(repository);
      const plan = makeImportPlan({
        phrasesToCreate: [makePhrase({ id: 'new-phrase' })],
        meaningsToPatch: [{ id: 'missing', patch: { translation: 'x' } }],
      });

      await expect(repository.applyImport(plan))
        .rejects.toMatchObject({ code: ERROR_CODE.NOT_FOUND });

      expect(await repository.getPhraseById('new-phrase')).toBeUndefined();
      expect((await repository.getMeaningById('m1'))?.translation).toBe('бегать');
    });

    test('T16: a partial import applies valid entries and returns structured errors', async () => {
      const repository = createRepository();
      const plan = planImport({
        entries: [
          makeEntry(),
          makeEntry({ lemma: 'walk', examples: [] }),
        ],
        currentMeanings: [],
        currentPhrases: [],
        createId: makeIdGenerator(),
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

    test('applies meaning patches and appends example links without duplicates', async () => {
      const repository = createRepository();
      await seed(repository);
      const plan = makeImportPlan({
        meaningsToPatch: [{ id: 'm1', patch: { translation: 'бежать быстро' }, addExampleIds: ['p1', 'p2'] }],
      });

      await repository.applyImport(plan);

      const meaning = await repository.getMeaningById('m1');

      expect(meaning?.translation).toBe('бежать быстро');
      expect(meaning?.exampleIds).toEqual(['p1', 'p2']);
    });
  });
};
