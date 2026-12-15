import { DomainError, ERROR_CODE } from '../../domain/errors';
import { computeEvaluation } from '../../domain/evaluation';
import type { ImportPlan, ImportResult } from '../../domain/import';
import type { ExamplePhrase, Meaning, MeaningPatch, PhrasePatch } from '../../types';
import type { EntityRepository, MeaningDraft, PhraseDraft } from './types';

type RepositorySeed = {
  meanings?: Meaning[];
  phrases?: ExamplePhrase[];
};

const clone = <T>(value: T): T => structuredClone(value);

const requireRecord = <T extends { id: string }>(
  records: Map<string, T>,
  id: string,
  entityName: string,
): T => {
  const record = records.get(id);

  if (!record) {
    throw new DomainError(ERROR_CODE.NOT_FOUND, `${entityName} "${id}" not found`);
  }

  return record;
};

export const createInMemoryRepository = (seed: RepositorySeed = {}): EntityRepository => {
  const meanings = new Map((seed.meanings ?? []).map((meaning) => [meaning.id, clone(meaning)]));
  const phrases = new Map((seed.phrases ?? []).map((phrase) => [phrase.id, clone(phrase)]));

  const filterExampleIds = (exampleIds: string[]): string[] => (
    exampleIds.filter((id) => phrases.has(id))
  );

  return {
    getAllMeanings: async () => [...meanings.values()].map(clone),
    getAllPhrases: async () => [...phrases.values()].map(clone),

    getMeaningById: async (id) => {
      const meaning = meanings.get(id);

      return meaning ? clone(meaning) : undefined;
    },
    getPhraseById: async (id) => {
      const phrase = phrases.get(id);

      return phrase ? clone(phrase) : undefined;
    },

    patchMeaning: async (id: string, patch: MeaningPatch) => {
      const current = requireRecord(meanings, id, 'Meaning');
      const next: Meaning = { ...current, ...patch, id: current.id };

      if (patch.exampleIds) {
        next.exampleIds = filterExampleIds(patch.exampleIds);
      }

      meanings.set(id, next);

      return clone(next);
    },

    patchPhrase: async (id: string, patch: PhrasePatch) => {
      const current = requireRecord(phrases, id, 'Phrase');
      const next: ExamplePhrase = { ...current, ...patch, id: current.id };

      phrases.set(id, next);

      return clone(next);
    },

    createMeaning: async (draft: MeaningDraft, options) => {
      const meaning: Meaning = {
        ...draft,
        id: options?.id ?? crypto.randomUUID(),
        exampleIds: filterExampleIds(draft.exampleIds),
      };

      meanings.set(meaning.id, meaning);

      return clone(meaning);
    },

    createPhrase: async (draft: PhraseDraft, options) => {
      const phrase: ExamplePhrase = {
        ...draft,
        id: options?.id ?? crypto.randomUUID(),
      };

      phrases.set(phrase.id, phrase);

      return clone(phrase);
    },

    deleteMeaning: async (id) => {
      meanings.delete(id);
    },

    deletePhrase: async (id) => {
      phrases.delete(id);

      for (const [meaningId, meaning] of meanings) {
        if (!meaning.exampleIds.includes(id)) continue;

        meanings.set(meaningId, {
          ...meaning,
          exampleIds: meaning.exampleIds.filter((phraseId) => phraseId !== id),
        });
      }
    },

    evaluate: async ({ meaningId, phraseId, result, now }) => {
      const meaning = requireRecord(meanings, meaningId, 'Meaning');
      const phrase = requireRecord(phrases, phraseId, 'Phrase');
      const { meaningPatch, phrasePatch } = computeEvaluation({ meaning, result, now });

      const nextMeaning: Meaning = { ...meaning, ...meaningPatch };
      const nextPhrase: ExamplePhrase = { ...phrase, ...phrasePatch };

      meanings.set(meaningId, nextMeaning);
      phrases.set(phraseId, nextPhrase);

      return { meaning: clone(nextMeaning), phrase: clone(nextPhrase) };
    },

    applyImport: async (plan: ImportPlan): Promise<ImportResult> => {
      const nextMeanings = new Map(meanings);
      const nextPhrases = new Map(phrases);

      for (const phrase of plan.phrasesToCreate) {
        nextPhrases.set(phrase.id, clone(phrase));
      }

      for (const entry of plan.phrasesToPatch) {
        const current = nextPhrases.get(entry.id);

        if (!current) {
          throw new DomainError(ERROR_CODE.NOT_FOUND, `Phrase "${entry.id}" not found`);
        }

        nextPhrases.set(entry.id, { ...current, ...entry.patch, id: current.id });
      }

      const validPhraseIds = new Set(nextPhrases.keys());
      const filterIds = (ids: string[]): string[] => ids.filter((id) => validPhraseIds.has(id));

      for (const meaning of plan.meaningsToCreate) {
        nextMeanings.set(meaning.id, {
          ...clone(meaning),
          exampleIds: filterIds(meaning.exampleIds),
        });
      }

      for (const entry of plan.meaningsToPatch) {
        const current = nextMeanings.get(entry.id);

        if (!current) {
          throw new DomainError(ERROR_CODE.NOT_FOUND, `Meaning "${entry.id}" not found`);
        }

        const next: Meaning = { ...current, ...entry.patch, id: current.id };
        const linkedIds = entry.patch.exampleIds ?? current.exampleIds;
        const withNewIds = entry.addExampleIds
          ? [...new Set([...linkedIds, ...entry.addExampleIds])]
          : linkedIds;

        next.exampleIds = filterIds(withNewIds);
        nextMeanings.set(entry.id, next);
      }

      meanings.clear();
      phrases.clear();

      for (const [id, meaning] of nextMeanings) meanings.set(id, meaning);
      for (const [id, phrase] of nextPhrases) phrases.set(id, phrase);

      return { ...plan.stats, errors: plan.errors };
    },
  };
};
