// Index corresponds to knowledge level - 1
// REPEAT_INTERVALS_DAYS[0] = level 1, REPEAT_INTERVALS_DAYS[7] = level 8
export const REPEAT_INTERVALS_DAYS = [0, 2, 3, 5, 7, 10, 14, 20] as const;

export const MS_PER_DAY = 86_400_000;

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export const SESSION_SIZE = 42;

// Single source of truth for domain enums. Types are derived from the values.
export const POS_VALUES = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'pronoun',
  'preposition',
  'conjunction',
  'interjection',
] as const;

export type PartOfSpeech = (typeof POS_VALUES)[number];

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const CEFR_VALUES: ReadonlySet<string> = new Set(CEFR_LEVELS);

export const KNOWLEDGE_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export type KnowledgeLevel = (typeof KNOWLEDGE_LEVELS)[number];

export const MIN_KNOWLEDGE_LEVEL: KnowledgeLevel = KNOWLEDGE_LEVELS[0];

// The tuple is never empty, so the last element always exists.
export const MAX_KNOWLEDGE_LEVEL: KnowledgeLevel = KNOWLEDGE_LEVELS[KNOWLEDGE_LEVELS.length - 1]!;

export const KNOWLEDGE_LEVEL_VALUES: ReadonlySet<number> = new Set(KNOWLEDGE_LEVELS);

export const POS_LABELS: Record<PartOfSpeech, string> = {
  noun: 'Noun',
  verb: 'Verb',
  adjective: 'Adjective',
  adverb: 'Adverb',
  pronoun: 'Pronoun',
  preposition: 'Preposition',
  conjunction: 'Conjunction',
  interjection: 'Interjection',
};

export const DEFAULT_POS: PartOfSpeech = 'noun';

export const DEFAULT_CEFR_LEVEL: CefrLevel = 'A1';

export const DEFAULT_KNOWLEDGE_LEVEL: KnowledgeLevel = MIN_KNOWLEDGE_LEVEL;
