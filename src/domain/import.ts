import { DEFAULT_KNOWLEDGE_LEVEL } from '../constants';
import type {
  CefrLevel,
  ExamplePhrase,
  ExportData,
  Meaning,
  MeaningPatch,
  PartOfSpeech,
  PhrasePatch,
} from '../types';
import { meaningIdentityKey, normalizeWhitespace, phraseIdentityKey } from './normalize';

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

export const IMPORT_ERROR_CODE = {
  PARSE: 'parse',
  VALIDATION: 'validation',
  DUPLICATE_ID: 'duplicate_id',
  NOT_FOUND: 'not_found',
  UNKNOWN: 'unknown',
} as const;

export type ImportErrorCode = (typeof IMPORT_ERROR_CODE)[keyof typeof IMPORT_ERROR_CODE];

export type ImportError = {
  code: ImportErrorCode;
  message: string;
  blockIndex?: number;
  rawText?: string;
  details?: string;
};

export const makeImportError = (
  code: ImportErrorCode,
  message: string,
  fields?: Omit<ImportError, 'code' | 'message'>,
): ImportError => ({ code, message, ...fields });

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

export const formatImportSummary = ({
  created,
  merged,
  phrasesCreated,
  phrasesReused,
}: ImportStats): string => (
  `${created} meaning(s) created, ${merged} merged, `
  + `${phrasesCreated} phrase(s) created, ${phrasesReused} reused`
);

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

type PlanImportArgs = {
  entries: ParsedMeaning[];
  currentMeanings: Meaning[];
  currentPhrases: ExamplePhrase[];
  createId?: () => string;
  now?: number;
};

const emptyStats = (): ImportStats => ({
  created: 0,
  merged: 0,
  phrasesCreated: 0,
  phrasesReused: 0,
  translationConflicts: 0,
});

const hasTranslationChanged = (existing: ExamplePhrase, translation: string): boolean => (
  normalizeWhitespace(existing.translation) !== normalizeWhitespace(translation)
);

const unique = (values: string[]): string[] => [...new Set(values)];

export const planImport = ({
  entries,
  currentMeanings,
  currentPhrases,
  createId = () => crypto.randomUUID(),
  now = Date.now(),
}: PlanImportArgs): ImportPlan => {
  const phrasesByKey = new Map(currentPhrases.map((phrase) => [phraseIdentityKey(phrase.text), phrase]));
  const meaningsByKey = new Map(currentMeanings.map((meaning) => [meaningIdentityKey(meaning), meaning]));

  const meaningsToCreate: Meaning[] = [];
  const meaningsToPatch: MeaningPatchEntry[] = [];
  const phrasesToCreate: ExamplePhrase[] = [];
  const errors: ImportError[] = [];
  const stats = emptyStats();

  for (const [blockIndex, entry] of entries.entries()) {
    const lemma = entry.lemma.trim();
    const translation = entry.translation.trim();

    if (!lemma || !translation) {
      errors.push({
        code: IMPORT_ERROR_CODE.VALIDATION,
        message: 'Lemma and translation are required',
        blockIndex,
      });
      continue;
    }

    if (entry.examples.length === 0) {
      errors.push({
        code: IMPORT_ERROR_CODE.VALIDATION,
        message: 'At least one example is required',
        blockIndex,
      });
      continue;
    }

    const exampleIds: string[] = [];

    for (const example of entry.examples) {
      const key = phraseIdentityKey(example.text);

      if (!key) {
        errors.push({
          code: IMPORT_ERROR_CODE.VALIDATION,
          message: 'Example text is empty',
          blockIndex,
        });
        continue;
      }

      const existingPhrase = phrasesByKey.get(key);

      if (existingPhrase) {
        stats.phrasesReused += 1;

        if (hasTranslationChanged(existingPhrase, example.translation)) {
          stats.translationConflicts += 1;
        }

        exampleIds.push(existingPhrase.id);
        continue;
      }

      const phrase: ExamplePhrase = {
        id: createId(),
        text: example.text.trim(),
        translation: example.translation.trim(),
      };

      phrasesByKey.set(key, phrase);
      phrasesToCreate.push(phrase);
      stats.phrasesCreated += 1;
      exampleIds.push(phrase.id);
    }

    const resolvedExampleIds = unique(exampleIds);

    if (resolvedExampleIds.length === 0) continue;

    const identityKey = meaningIdentityKey({ lemma, pos: entry.pos });
    const existingMeaning = meaningsByKey.get(identityKey);

    if (existingMeaning) {
      const patch: MeaningPatch = {
        translation,
        cefrLevel: entry.cefrLevel,
      };

      if (entry.description?.trim()) {
        patch.description = entry.description.trim();
      }

      meaningsToPatch.push({
        id: existingMeaning.id,
        patch,
        addExampleIds: resolvedExampleIds,
      });
      stats.merged += 1;
      continue;
    }

    const meaning: Meaning = {
      id: createId(),
      lemma,
      translation,
      description: entry.description?.trim() || undefined,
      pos: entry.pos,
      cefrLevel: entry.cefrLevel,
      exampleIds: resolvedExampleIds,
      knowledgeLvl: DEFAULT_KNOWLEDGE_LEVEL,
      showAfterTimestamp: now,
    };

    meaningsByKey.set(identityKey, meaning);
    meaningsToCreate.push(meaning);
    stats.created += 1;
  }

  return {
    meaningsToCreate,
    meaningsToPatch,
    phrasesToCreate,
    phrasesToPatch: [],
    stats,
    errors,
  };
};

type PlanBackupImportArgs = {
  data: ExportData;
  currentMeanings: Meaning[];
  currentPhrases: ExamplePhrase[];
};

const splitPatch = <T extends { id: string }>(entity: T): Omit<T, 'id'> => {
  const { id: _id, ...patch } = entity;
  void _id;

  return patch;
};

export const planBackupImport = ({
  data,
  currentMeanings,
  currentPhrases,
}: PlanBackupImportArgs): ImportPlan => {
  const errors: ImportError[] = [];
  const stats = emptyStats();

  const currentPhraseIds = new Set(currentPhrases.map((phrase) => phrase.id));
  const currentMeaningIds = new Set(currentMeanings.map((meaning) => meaning.id));

  const phrasesToCreate: ExamplePhrase[] = [];
  const phrasesToPatch: PhrasePatchEntry[] = [];
  const filePhraseIds = new Set<string>();
  const seenPhraseIds = new Set<string>();

  for (const phrase of data.phrases) {
    if (seenPhraseIds.has(phrase.id)) {
      errors.push({
        code: IMPORT_ERROR_CODE.DUPLICATE_ID,
        message: `Duplicate phrase id "${phrase.id}" ignored`,
        details: phrase.text,
      });
      continue;
    }

    seenPhraseIds.add(phrase.id);
    filePhraseIds.add(phrase.id);

    if (currentPhraseIds.has(phrase.id)) {
      phrasesToPatch.push({ id: phrase.id, patch: splitPatch(phrase) });
      stats.phrasesReused += 1;
      continue;
    }

    phrasesToCreate.push(phrase);
    stats.phrasesCreated += 1;
  }

  const validPhraseIds = new Set([...currentPhraseIds, ...filePhraseIds]);

  const meaningsToCreate: Meaning[] = [];
  const meaningsToPatch: MeaningPatchEntry[] = [];
  const seenMeaningIds = new Set<string>();

  for (const meaning of data.meanings) {
    if (seenMeaningIds.has(meaning.id)) {
      errors.push({
        code: IMPORT_ERROR_CODE.DUPLICATE_ID,
        message: `Duplicate meaning id "${meaning.id}" ignored`,
        details: meaning.lemma,
      });
      continue;
    }

    seenMeaningIds.add(meaning.id);

    const exampleIds = unique(meaning.exampleIds).filter((id) => validPhraseIds.has(id));

    if (currentMeaningIds.has(meaning.id)) {
      meaningsToPatch.push({
        id: meaning.id,
        patch: {
          ...splitPatch(meaning),
          exampleIds,
        },
      });
      stats.merged += 1;
      continue;
    }

    meaningsToCreate.push({ ...meaning, exampleIds });
    stats.created += 1;
  }

  return {
    meaningsToCreate,
    meaningsToPatch,
    phrasesToCreate,
    phrasesToPatch,
    stats,
    errors,
  };
};

export type VersionCheckResult = {
  ok: boolean;
  message?: string;
};

const parseMajor = (version: string): number | null => {
  const match = /^(\d+)/.exec(version.trim());

  return match ? Number(match[1]) : null;
};

export const checkVersionCompatibility = ({
  fileVersion,
  currentVersion,
}: {
  fileVersion: string;
  currentVersion: string;
}): VersionCheckResult => {
  if (!fileVersion.trim()) {
    return {
      ok: true,
      message: 'Backup has no version. Importing anyway.',
    };
  }

  const fileMajor = parseMajor(fileVersion);
  const currentMajor = parseMajor(currentVersion);

  if (fileMajor === null || currentMajor === null) {
    return {
      ok: true,
      message: `Cannot compare backup version "${fileVersion}" with "${currentVersion}". Importing anyway.`,
    };
  }

  if (fileMajor !== currentMajor) {
    return {
      ok: false,
      message: `Incompatible backup version "${fileVersion}" (current "${currentVersion}").`,
    };
  }

  return { ok: true };
};
