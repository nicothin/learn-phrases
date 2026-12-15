import type { ExamplePhrase, Meaning, MeaningPatch, PhrasePatch } from '../../types';
import type { ImportPlan, ImportResult } from '../../domain/types';

export type RepositorySeed = {
  meanings?: Meaning[];
  phrases?: ExamplePhrase[];
};

export type MeaningDraft = Omit<Meaning, 'id'>;
export type PhraseDraft = Omit<ExamplePhrase, 'id'>;

export type EntityRepository = {
  getAllMeanings(): Promise<Meaning[]>;
  getAllPhrases(): Promise<ExamplePhrase[]>;

  getMeaningById(id: string): Promise<Meaning | undefined>;
  getPhraseById(id: string): Promise<ExamplePhrase | undefined>;

  patchMeaning(id: string, patch: MeaningPatch): Promise<Meaning>;
  patchPhrase(id: string, patch: PhrasePatch): Promise<ExamplePhrase>;

  createMeaning(draft: MeaningDraft, options?: { id?: string }): Promise<Meaning>;
  createPhrase(draft: PhraseDraft, options?: { id?: string }): Promise<ExamplePhrase>;

  deleteMeaning(id: string): Promise<void>;
  deletePhrase(id: string): Promise<void>;

  evaluate(args: {
    meaningId: string;
    phraseId: string;
    result: 'correct' | 'incorrect';
    now: number;
  }): Promise<{ meaning: Meaning; phrase: ExamplePhrase }>;

  applyImport(plan: ImportPlan): Promise<ImportResult>;
};
