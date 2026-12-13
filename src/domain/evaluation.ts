import { MAX_KNOWLEDGE_LEVEL, MIN_KNOWLEDGE_LEVEL, MS_PER_DAY, REPEAT_INTERVALS_DAYS } from '../constants';
import type { Meaning, MeaningPatch, PhrasePatch } from '../types';

export type EvaluationResult = 'correct' | 'incorrect';

type EvaluationPatch = {
  meaningPatch: MeaningPatch;
  phrasePatch: PhrasePatch;
};

export const computeEvaluation = ({
  meaning,
  result,
  now,
}: {
  meaning: Meaning;
  result: EvaluationResult;
  now: number;
}): EvaluationPatch => {
  const delta = result === 'correct' ? 1 : -1;
  const level = Math.min(MAX_KNOWLEDGE_LEVEL, Math.max(MIN_KNOWLEDGE_LEVEL, meaning.knowledgeLvl + delta)) as Meaning['knowledgeLvl'];
  const showAfterTimestamp = result === 'correct'
    ? now + REPEAT_INTERVALS_DAYS[level - 1]! * MS_PER_DAY
    : now;

  return {
    meaningPatch: {
      knowledgeLvl: level,
      showAfterTimestamp,
      lastShowTimestamp: now,
    },
    phrasePatch: {
      lastShownTimestamp: now,
    },
  };
};
