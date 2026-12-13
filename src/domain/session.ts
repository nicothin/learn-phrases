import { MAX_KNOWLEDGE_LEVEL, SESSION_SIZE } from '../constants';
import type { ExamplePhrase, LearningItem, Meaning, SelectedItem, Session } from '../types';

type SessionSource = {
  meanings: Meaning[];
  phrasesById: Map<string, ExamplePhrase>;
  now: number;
  size?: number;
};

type ReconcileSource = {
  session: Session;
  meaningsById: Map<string, Meaning>;
  phrasesById: Map<string, ExamplePhrase>;
  now: number;
  size?: number;
};

const compareMeaningPriority = (a: Meaning, b: Meaning): number => {
  const byLastShown = (a.lastShowTimestamp ?? 0) - (b.lastShowTimestamp ?? 0);

  return byLastShown !== 0 ? byLastShown : a.id.localeCompare(b.id);
};

const isPhraseBefore = (a: ExamplePhrase, b: ExamplePhrase): boolean => {
  const byLastShown = (a.lastShownTimestamp ?? 0) - (b.lastShownTimestamp ?? 0);

  return byLastShown !== 0 ? byLastShown < 0 : a.id.localeCompare(b.id) < 0;
};

export const indexPhrases = (
  phrases: Iterable<ExamplePhrase>,
): Map<string, ExamplePhrase> => new Map([...phrases].map((phrase) => [phrase.id, phrase]));

export const resolveMeaningPhrases = (
  meaning: Meaning,
  phrasesById: Map<string, ExamplePhrase>,
): ExamplePhrase[] => (
  meaning.exampleIds
    .map((id) => phrasesById.get(id))
    .filter((phrase): phrase is ExamplePhrase => phrase != null)
);

export const selectPhrase = (
  meaning: Meaning,
  phrasesById: Map<string, ExamplePhrase>,
): ExamplePhrase | null => {
  const phrases = resolveMeaningPhrases(meaning, phrasesById);

  if (phrases.length === 0) return null;

  return phrases.reduce((best, current) => (
    isPhraseBefore(current, best) ? current : best
  ));
};

export const isEligible = (
  meaning: Meaning,
  phrasesById: Map<string, ExamplePhrase>,
  now: number,
): boolean => {
  if (meaning.knowledgeLvl >= MAX_KNOWLEDGE_LEVEL) return false;

  const isDue = meaning.showAfterTimestamp == null
    || meaning.showAfterTimestamp === 0
    || meaning.showAfterTimestamp <= now;

  return isDue && resolveMeaningPhrases(meaning, phrasesById).length > 0;
};

const pickItems = (
  meanings: Meaning[],
  phrasesById: Map<string, ExamplePhrase>,
  limit: number,
): SelectedItem[] => {
  const items: SelectedItem[] = [];

  for (const meaning of meanings) {
    if (items.length >= limit) break;

    const phrase = selectPhrase(meaning, phrasesById);

    if (phrase) {
      items.push({ meaningId: meaning.id, phraseId: phrase.id });
    }
  }

  return items;
};

export const buildSession = ({
  meanings,
  phrasesById,
  now,
  size = SESSION_SIZE,
}: SessionSource): Session => {
  const eligible = meanings
    .filter((meaning) => isEligible(meaning, phrasesById, now))
    .sort(compareMeaningPriority);

  return {
    id: crypto.randomUUID(),
    startedAt: now,
    items: pickItems(eligible, phrasesById, size),
  };
};

/**
 * Keeps the current selection stable: survivors never change position, new
 * eligible meanings are appended, broken items are removed or get a fallback
 * phrase in place. Idempotent.
 */
export const reconcileSession = ({
  session,
  meaningsById,
  phrasesById,
  now,
  size = SESSION_SIZE,
}: ReconcileSource): Session => {
  const items: SelectedItem[] = [];

  for (const item of session.items) {
    const meaning = meaningsById.get(item.meaningId);

    if (!meaning) continue;

    const phrase = phrasesById.get(item.phraseId);

    if (phrase && meaning.exampleIds.includes(item.phraseId)) {
      items.push(item);
      continue;
    }

    const fallback = selectPhrase(meaning, phrasesById);

    if (fallback) {
      items.push({ ...item, phraseId: fallback.id });
    }
  }

  const known = new Set(items.map((item) => item.meaningId));
  const candidates = [...meaningsById.values()]
    .filter((meaning) => !known.has(meaning.id) && isEligible(meaning, phrasesById, now))
    .sort(compareMeaningPriority);

  items.push(...pickItems(candidates, phrasesById, Math.max(0, size - items.length)));

  return { ...session, items };
};

export const resolveItems = (
  session: Session,
  meaningsById: Map<string, Meaning>,
  phrasesById: Map<string, ExamplePhrase>,
): LearningItem[] => {
  const items: LearningItem[] = [];

  for (const selected of session.items) {
    const meaning = meaningsById.get(selected.meaningId);
    const phrase = phrasesById.get(selected.phraseId);

    if (!meaning || !phrase || !meaning.exampleIds.includes(phrase.id)) continue;

    items.push({ meaning, phrase });
  }

  return items;
};

/**
 * UI2: keep the active card while its meaning is present, otherwise take the
 * card at the previous index, clamped to the last position.
 */
export const resolveActiveIndex = (
  meaningIds: string[],
  activeMeaningId: string | null,
  previousIndex: number,
): number => {
  if (meaningIds.length === 0) return 0;

  const activeIndex = activeMeaningId ? meaningIds.indexOf(activeMeaningId) : -1;

  if (activeIndex !== -1) return activeIndex;

  return Math.min(Math.max(previousIndex, 0), meaningIds.length - 1);
};

/** Uniform Fisher-Yates shuffle; the only place where randomness is allowed. */
export const shuffleItems = <T>(items: T[], random: () => number = Math.random): T[] => {
  const result = [...items];

  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = result[index];
    const swap = result[swapIndex];

    if (current === undefined || swap === undefined) continue;

    result[index] = swap;
    result[swapIndex] = current;
  }

  return result;
};
