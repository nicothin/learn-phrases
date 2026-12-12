import type { CefrLevel, KnowledgeLevel, PartOfSpeech } from './constants';

export type { CefrLevel, KnowledgeLevel, PartOfSpeech };

export interface ExamplePhrase {
  id: string;
  text: string;
  textDescription?: string;
  translation: string;
  translationDescription?: string;
  lastShownTimestamp?: number;
}

export interface Meaning {
  id: string;
  lemma: string;
  translation: string;
  description?: string;
  pos: PartOfSpeech;
  cefrLevel: CefrLevel;
  exampleIds: string[];
  knowledgeLvl: KnowledgeLevel;
  showAfterTimestamp?: number;
  lastShowTimestamp?: number;
}

export type MeaningPatch = Partial<Omit<Meaning, 'id'>>;

export type PhrasePatch = Partial<Omit<ExamplePhrase, 'id'>>;

/** A session stores the selection only; content is resolved from the store. */
export type SelectedItem = {
  meaningId: string;
  phraseId: string;
};

export type Session = {
  id: string;
  startedAt: number;
  items: SelectedItem[];
};

/** Resolved view for UI; built in render, never stored in a session. */
export interface LearningItem {
  meaning: Meaning;
  phrase: ExamplePhrase;
}

export interface UserSettings {
  githubToken: string;
  gistId: string;
  preferredTheme: 'light' | 'dark' | 'system';
}

export interface ExportData {
  meta: {
    version: string;
    kind?: 'backup';
  };
  meanings: Meaning[];
  phrases: ExamplePhrase[];
}

export interface Log {
  type: 'ERROR';
  message: string;
  details?: string;
}
