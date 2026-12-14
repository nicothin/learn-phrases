import { useCallback, useRef, useState } from 'react';

import { evaluate } from '../services/store/commands';
import { NOTIFICATION_TYPE, notification } from '../services/notification';
import { getErrorMessage } from '@shared/helpers';
import type { EvaluationResult } from '../domain/evaluation';
import type { LearningItem } from '../types';

export const useLearningActions = (item: LearningItem | null) => {
  const [isPending, setIsPending] = useState(false);
  const pendingRef = useRef(false);

  const run = useCallback(async (result: EvaluationResult): Promise<boolean> => {
    if (!item || pendingRef.current) return false;

    pendingRef.current = true;
    setIsPending(true);

    try {
      await evaluate({
        meaningId: item.meaning.id,
        phraseId: item.phrase.id,
        result,
        now: Date.now(),
      });

      return true;
    } catch (error) {
      notification.add({
        text: 'Could not save evaluation',
        type: NOTIFICATION_TYPE.ERROR,
        description: getErrorMessage(error),
      });

      return false;
    } finally {
      pendingRef.current = false;
      setIsPending(false);
    }
  }, [item]);

  const handleCorrect = useCallback(() => run('correct'), [run]);
  const handleIncorrect = useCallback(() => run('incorrect'), [run]);

  return { handleCorrect, handleIncorrect, isPending };
};
