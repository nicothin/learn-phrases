import { CEFR_VALUES, DEFAULT_KNOWLEDGE_LEVEL, KNOWLEDGE_LEVEL_VALUES, POS_VALUES } from '../../../constants';
import { isStringArray } from '../../../shared/helpers/isStringArray';
import type { Meaning, PartOfSpeech } from '../../../types';

const isValidTimestamp = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

export const makeValidMeaning = (raw: unknown): Meaning | null => {
  if (!(raw !== null && typeof raw === 'object' && !Array.isArray(raw))) return null;

  const { lemma, translation, description, pos, cefrLevel, exampleIds, id, knowledgeLvl, showAfterTimestamp, lastShowTimestamp } = raw as {
    lemma?: unknown;
    translation?: unknown;
    description?: unknown;
    pos?: unknown;
    cefrLevel?: unknown;
    exampleIds?: unknown;
    id?: unknown;
    knowledgeLvl?: unknown;
    showAfterTimestamp?: unknown;
    lastShowTimestamp?: unknown;
  };

  if (typeof lemma !== 'string' || lemma.trim() === '') return null;
  if (typeof translation !== 'string' || translation.trim() === '') return null;
  if (!POS_VALUES.includes(pos as PartOfSpeech)) return null;
  if (typeof cefrLevel !== 'string' || !CEFR_VALUES.has(cefrLevel)) return null;

  // References are filtered against the DB when the plan is applied (I9).
  // Keeping ids from the file lets meanings-only backups keep links to
  // phrases that already exist in the database (T8).
  const resolvedExampleIds: string[] = isStringArray(exampleIds) ? [...exampleIds] : [];

  return {
    id: typeof id === 'string' && id.trim() !== '' ? id.trim() : crypto.randomUUID(),
    lemma: lemma.trim(),
    translation: translation.trim(),
    pos: pos as PartOfSpeech,
    cefrLevel: cefrLevel as Meaning['cefrLevel'],
    exampleIds: resolvedExampleIds,
    description: typeof description === 'string' && description.trim() !== '' ? description.trim() : undefined,
    knowledgeLvl: KNOWLEDGE_LEVEL_VALUES.has(knowledgeLvl as number) ? (knowledgeLvl as Meaning['knowledgeLvl']) : DEFAULT_KNOWLEDGE_LEVEL,
    showAfterTimestamp: isValidTimestamp(showAfterTimestamp) ? showAfterTimestamp : Date.now(),
    lastShowTimestamp: isValidTimestamp(lastShowTimestamp) ? lastShowTimestamp : undefined,
  };
};
