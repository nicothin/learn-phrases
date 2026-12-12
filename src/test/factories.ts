import type { ImportPlan, ImportStats } from '../domain/import';
import type { ExamplePhrase, Meaning } from '../types';

let sequence = 0;

const nextId = (prefix: string): string => {
  sequence += 1;

  return `${prefix}-${sequence}`;
};

export const makePhrase = (overrides: Partial<ExamplePhrase> = {}): ExamplePhrase => ({
  id: nextId('phrase'),
  text: 'I run every day',
  translation: 'Я бегу каждый день',
  ...overrides,
});

export const makeMeaning = (overrides: Partial<Meaning> = {}): Meaning => ({
  id: nextId('meaning'),
  lemma: 'run',
  translation: 'бегать',
  pos: 'verb',
  cefrLevel: 'A1',
  exampleIds: [],
  knowledgeLvl: 1,
  showAfterTimestamp: 0,
  ...overrides,
});

export const makeStats = (overrides: Partial<ImportStats> = {}): ImportStats => ({
  created: 0,
  merged: 0,
  phrasesCreated: 0,
  phrasesReused: 0,
  translationConflicts: 0,
  ...overrides,
});

export const makeImportPlan = (overrides: Partial<ImportPlan> = {}): ImportPlan => ({
  meaningsToCreate: [],
  meaningsToPatch: [],
  phrasesToCreate: [],
  phrasesToPatch: [],
  stats: makeStats(),
  errors: [],
  ...overrides,
});
