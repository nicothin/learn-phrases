import type { EvaluationResult } from '../../domain/types';
import type { ExamplePhrase, Meaning, Session, UserSettings } from '../../types';

export type StoreState = {
  meanings: Record<string, Meaning>;
  phrases: Record<string, ExamplePhrase>;
  settings: UserSettings;
  isHydrated: boolean;
  isHydrating: boolean;
  hydrateError: string | null;
  hydrate: () => Promise<void>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  getMeaningById: (id: string) => Meaning | undefined;
  getPhraseById: (id: string) => ExamplePhrase | undefined;
};

export type SessionState = {
  session: Session | null;
  evaluatedMap: Record<string, EvaluationResult>;

  generate: () => Promise<void>;
  refresh: () => Promise<void>;
  markEvaluated: (meaningId: string, result: EvaluationResult) => void;
  clear: () => void;
};

export type UIState = {
  editableMeaning: Partial<Meaning> | null;
  setEditableMeaning: (meaning: Partial<Meaning> | null) => void;
  editablePhrase: Partial<ExamplePhrase> | null;
  setEditablePhrase: (phrase: Partial<ExamplePhrase> | null) => void;
  importModalOpen: boolean;
  setImportModalOpen: (open: boolean) => void;
};
