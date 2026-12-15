import type {
  CefrLevel,
  ExamplePhrase,
  ExportData,
  Meaning,
  MeaningPatch,
  PartOfSpeech,
  PhrasePatch,
  Session,
} from '../types';
import type { ERROR_CODE, IMPORT_ERROR_CODE } from './constants';

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

export type EvaluationResult = 'correct' | 'incorrect';

export type EvaluationPatch = {
  meaningPatch: MeaningPatch;
  phrasePatch: PhrasePatch;
};

export type ParsedExample = {
  text: string;
  translation: string;
};

export type ParsedMeaning = {
  lemma: string;
  translation: string;
  description?: string;
  pos: PartOfSpeech;
  cefrLevel: CefrLevel;
  examples: ParsedExample[];
};

export type ImportErrorCode = (typeof IMPORT_ERROR_CODE)[keyof typeof IMPORT_ERROR_CODE];

export type ImportError = {
  code: ImportErrorCode;
  message: string;
  blockIndex?: number;
  rawText?: string;
  details?: string;
};

export type ImportStats = {
  created: number;
  merged: number;
  phrasesCreated: number;
  phrasesReused: number;
  translationConflicts: number;
};

export type ImportResult = ImportStats & {
  errors: ImportError[];
};

export type MeaningPatchEntry = {
  id: string;
  patch: MeaningPatch;
  addExampleIds?: string[];
};

export type PhrasePatchEntry = {
  id: string;
  patch: PhrasePatch;
};

export type ImportPlan = {
  meaningsToCreate: Meaning[];
  meaningsToPatch: MeaningPatchEntry[];
  phrasesToCreate: ExamplePhrase[];
  phrasesToPatch: PhrasePatchEntry[];
  stats: ImportStats;
  errors: ImportError[];
};

export type PlanImportArgs = {
  entries: ParsedMeaning[];
  currentMeanings: Meaning[];
  currentPhrases: ExamplePhrase[];
  createId?: () => string;
  now?: number;
};

export type PlanBackupImportArgs = {
  data: ExportData;
  currentMeanings: Meaning[];
  currentPhrases: ExamplePhrase[];
};

export type VersionCheckResult = {
  ok: boolean;
  message?: string;
};

export type SessionSource = {
  meanings: Meaning[];
  phrasesById: Map<string, ExamplePhrase>;
  now: number;
  size?: number;
};

export type ReconcileSource = {
  session: Session;
  meaningsById: Map<string, Meaning>;
  phrasesById: Map<string, ExamplePhrase>;
  now: number;
  size?: number;
};
