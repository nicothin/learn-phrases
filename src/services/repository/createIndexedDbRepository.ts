import { ERROR_CODE } from '../../domain/constants';
import { DomainError } from '../../domain/errors';
import { computeEvaluation } from '../../domain/evaluation';
import type { ImportPlan, ImportResult } from '../../domain/types';
import type { ExamplePhrase, Meaning, MeaningPatch, PhrasePatch } from '../../types';
import { getAll, runTx, requestToPromise } from '../db/connection';
import type { EntityRepository, MeaningDraft, PhraseDraft } from './types';

const requireRecord = <T>(
  record: T | undefined,
  id: string,
  entityName: string,
): T => {
  if (record === undefined) {
    throw new DomainError(ERROR_CODE.NOT_FOUND, `${entityName} "${id}" not found`);
  }

  return record;
};

const readPhraseIds = async (tx: IDBTransaction): Promise<Set<string>> => {
  const keys = await requestToPromise<IDBValidKey[]>(tx.objectStore('phrases').getAllKeys());

  return new Set(keys.map(String));
};

export const createIndexedDbRepository = (): EntityRepository => ({
  getAllMeanings: () => getAll<Meaning>('meanings'),
  getAllPhrases: () => getAll<ExamplePhrase>('phrases'),

  getMeaningById: (id) => runTx('meanings', 'readonly', async (tx) => (
    requestToPromise<Meaning | undefined>(tx.objectStore('meanings').get(id))
  )),

  getPhraseById: (id) => runTx('phrases', 'readonly', async (tx) => (
    requestToPromise<ExamplePhrase | undefined>(tx.objectStore('phrases').get(id))
  )),

  patchMeaning: (id, patch: MeaningPatch) => runTx(['meanings', 'phrases'], 'readwrite', async (tx) => {
    const current = requireRecord(
      await requestToPromise<Meaning | undefined>(tx.objectStore('meanings').get(id)),
      id,
      'Meaning',
    );
    const next: Meaning = { ...current, ...patch, id: current.id };

    if (patch.exampleIds) {
      const validPhraseIds = await readPhraseIds(tx);
      next.exampleIds = patch.exampleIds.filter((phraseId) => validPhraseIds.has(phraseId));
    }

    await requestToPromise(tx.objectStore('meanings').put(next));

    return next;
  }),

  patchPhrase: (id, patch: PhrasePatch) => runTx('phrases', 'readwrite', async (tx) => {
    const current = requireRecord(
      await requestToPromise<ExamplePhrase | undefined>(tx.objectStore('phrases').get(id)),
      id,
      'Phrase',
    );
    const next: ExamplePhrase = { ...current, ...patch, id: current.id };

    await requestToPromise(tx.objectStore('phrases').put(next));

    return next;
  }),

  createMeaning: (draft: MeaningDraft, options) => runTx(['meanings', 'phrases'], 'readwrite', async (tx) => {
    const validPhraseIds = await readPhraseIds(tx);
    const meaning: Meaning = {
      ...draft,
      id: options?.id ?? crypto.randomUUID(),
      exampleIds: draft.exampleIds.filter((phraseId) => validPhraseIds.has(phraseId)),
    };

    await requestToPromise(tx.objectStore('meanings').put(meaning));

    return meaning;
  }),

  createPhrase: (draft: PhraseDraft, options) => runTx('phrases', 'readwrite', async (tx) => {
    const phrase: ExamplePhrase = {
      ...draft,
      id: options?.id ?? crypto.randomUUID(),
    };

    await requestToPromise(tx.objectStore('phrases').put(phrase));

    return phrase;
  }),

  deleteMeaning: (id) => runTx('meanings', 'readwrite', async (tx) => {
    await requestToPromise(tx.objectStore('meanings').delete(id));
  }),

  deletePhrase: (id) => runTx(['meanings', 'phrases'], 'readwrite', async (tx) => {
    const meaningStore = tx.objectStore('meanings');
    const currentMeanings = await requestToPromise<Meaning[]>(meaningStore.getAll());

    await requestToPromise(tx.objectStore('phrases').delete(id));

    for (const meaning of currentMeanings) {
      if (!meaning.exampleIds.includes(id)) continue;

      await requestToPromise(meaningStore.put({
        ...meaning,
        exampleIds: meaning.exampleIds.filter((phraseId) => phraseId !== id),
      }));
    }
  }),

  evaluate: ({ meaningId, phraseId, result, now }) => runTx(['meanings', 'phrases'], 'readwrite', async (tx) => {
    const meaningStore = tx.objectStore('meanings');
    const phraseStore = tx.objectStore('phrases');
    const meaning = requireRecord(
      await requestToPromise<Meaning | undefined>(meaningStore.get(meaningId)),
      meaningId,
      'Meaning',
    );
    const phrase = requireRecord(
      await requestToPromise<ExamplePhrase | undefined>(phraseStore.get(phraseId)),
      phraseId,
      'Phrase',
    );
    const { meaningPatch, phrasePatch } = computeEvaluation({ meaning, result, now });

    const nextMeaning: Meaning = { ...meaning, ...meaningPatch };
    const nextPhrase: ExamplePhrase = { ...phrase, ...phrasePatch };

    await requestToPromise(meaningStore.put(nextMeaning));
    await requestToPromise(phraseStore.put(nextPhrase));

    return { meaning: nextMeaning, phrase: nextPhrase };
  }),

  applyImport: (plan: ImportPlan): Promise<ImportResult> => (
    runTx(['meanings', 'phrases'], 'readwrite', async (tx) => {
      const meaningStore = tx.objectStore('meanings');
      const phraseStore = tx.objectStore('phrases');

      for (const phrase of plan.phrasesToCreate) {
        await requestToPromise(phraseStore.put(phrase));
      }

      for (const entry of plan.phrasesToPatch) {
        const current = requireRecord(
          await requestToPromise<ExamplePhrase | undefined>(phraseStore.get(entry.id)),
          entry.id,
          'Phrase',
        );

        await requestToPromise(phraseStore.put({ ...current, ...entry.patch, id: current.id }));
      }

      const validPhraseIds = await readPhraseIds(tx);
      const filterIds = (ids: string[]): string[] => ids.filter((id) => validPhraseIds.has(id));

      for (const meaning of plan.meaningsToCreate) {
        await requestToPromise(meaningStore.put({
          ...meaning,
          exampleIds: filterIds(meaning.exampleIds),
        }));
      }

      for (const entry of plan.meaningsToPatch) {
        const current = requireRecord(
          await requestToPromise<Meaning | undefined>(meaningStore.get(entry.id)),
          entry.id,
          'Meaning',
        );
        const next: Meaning = { ...current, ...entry.patch, id: current.id };
        const linkedIds = entry.patch.exampleIds ?? current.exampleIds;
        const withNewIds = entry.addExampleIds
          ? [...new Set([...linkedIds, ...entry.addExampleIds])]
          : linkedIds;

        next.exampleIds = filterIds(withNewIds);
        await requestToPromise(meaningStore.put(next));
      }

      return { ...plan.stats, errors: plan.errors };
    })
  ),
});
