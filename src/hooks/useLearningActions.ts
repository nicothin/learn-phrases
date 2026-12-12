import { useCallback } from 'react';
import { evaluate } from '../services/store/commands';
import type { EvaluationResult } from '../domain/evaluation';
import type { LearningItem } from '../types';

export const useLearningActions = (item: LearningItem | null) => {
  const run = useCallback(async (result: EvaluationResult) => {
    if (!item) return;

    await evaluate({
      meaningId: item.meaning.id,
      phraseId: item.phrase.id,
      result,
      now: Date.now(),
    });
  }, [item]);

  const handleCorrect = useCallback(() => run('correct'), [run]);
  const handleIncorrect = useCallback(() => run('incorrect'), [run]);

  return { handleCorrect, handleIncorrect };
};
