import type { ImportPlan, ImportResult } from '../../domain/import';
import type { ExamplePhrase, Meaning, MeaningPatch, PhrasePatch } from '../../types';
import { repository } from '../repository';
import type { MeaningDraft, PhraseDraft } from '../repository';
import { useStore } from './index';

const storeMeanings = (records: Meaning[]): void => {
  useStore.setState((state) => ({
    meanings: {
      ...state.meanings,
      ...Object.fromEntries(records.map((meaning) => [meaning.id, meaning])),
    },
  }));
};

const storePhrases = (records: ExamplePhrase[]): void => {
  useStore.setState((state) => ({
    phrases: {
      ...state.phrases,
      ...Object.fromEntries(records.map((phrase) => [phrase.id, phrase])),
    },
  }));
};

export const createMeaning = async (
  draft: MeaningDraft,
  options?: { id?: string },
): Promise<Meaning> => {
  const meaning = await repository.createMeaning(draft, options);

  storeMeanings([meaning]);

  return meaning;
};

export const updateMeaning = async (id: string, patch: MeaningPatch): Promise<Meaning> => {
  const meaning = await repository.patchMeaning(id, patch);

  storeMeanings([meaning]);

  return meaning;
};

export const deleteMeaning = async (id: string): Promise<void> => {
  await repository.deleteMeaning(id);

  useStore.setState((state) => {
    const { [id]: _deleted, ...meanings } = state.meanings;
    void _deleted;

    return { meanings };
  });
};

export const createPhrase = async (
  draft: PhraseDraft,
  options?: { id?: string },
): Promise<ExamplePhrase> => {
  const phrase = await repository.createPhrase(draft, options);

  storePhrases([phrase]);

  return phrase;
};

export const updatePhrase = async (id: string, patch: PhrasePatch): Promise<ExamplePhrase> => {
  const phrase = await repository.patchPhrase(id, patch);

  storePhrases([phrase]);

  return phrase;
};

export const deletePhrase = async (id: string): Promise<void> => {
  await repository.deletePhrase(id);

  useStore.setState((state) => {
    const { [id]: _deleted, ...phrases } = state.phrases;
    void _deleted;

    const meanings = Object.fromEntries(
      Object.entries(state.meanings).map(([meaningId, meaning]) => (
        meaning.exampleIds.includes(id)
          ? [meaningId, {
            ...meaning,
            exampleIds: meaning.exampleIds.filter((phraseId) => phraseId !== id),
          }]
          : [meaningId, meaning]
      )),
    );

    return { phrases, meanings };
  });
};

export const evaluate = async (args: {
  meaningId: string;
  phraseId: string;
  result: 'correct' | 'incorrect';
  now: number;
}): Promise<void> => {
  const { meaning, phrase } = await repository.evaluate(args);

  storeMeanings([meaning]);
  storePhrases([phrase]);
};

export const applyImport = async (plan: ImportPlan): Promise<ImportResult> => {
  const result = await repository.applyImport(plan);

  const [meanings, phrases] = await Promise.all([
    repository.getAllMeanings(),
    repository.getAllPhrases(),
  ]);

  useStore.setState({
    meanings: Object.fromEntries(meanings.map((meaning) => [meaning.id, meaning])),
    phrases: Object.fromEntries(phrases.map((phrase) => [phrase.id, phrase])),
  });

  return result;
};
