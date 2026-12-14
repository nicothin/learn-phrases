import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useLearningActions } from '../useLearningActions';
import { evaluate } from '../../services/store/commands';
import { notification } from '../../services/notification';
import type { LearningItem } from '../../types';

vi.mock('../../services/store/commands', () => ({
  evaluate: vi.fn(),
}));

const ITEM: LearningItem = {
  meaning: {
    id: 'meaning-1',
    lemma: 'run',
    translation: 'бежать',
    pos: 'verb',
    cefrLevel: 'A1',
    exampleIds: ['phrase-1'],
    knowledgeLvl: 1,
  },
  phrase: {
    id: 'phrase-1',
    text: 'I run',
    translation: 'я бегу',
  },
};

const renderActions = (item: LearningItem | null = ITEM) => renderHook(
  ({ value }: { value: LearningItem | null }) => useLearningActions(value),
  { initialProps: { value: item } },
);

describe('useLearningActions', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(notification, 'add').mockReturnValue();
  });

  test('saves an evaluation and reports success', async () => {
    vi.mocked(evaluate).mockResolvedValue();

    const { result } = renderActions();

    let isSaved = false;
    await act(async () => {
      isSaved = await result.current.handleCorrect();
    });

    expect(isSaved).toBe(true);
    expect(evaluate).toHaveBeenCalledWith({
      meaningId: 'meaning-1',
      phraseId: 'phrase-1',
      result: 'correct',
      now: expect.any(Number),
    });
  });

  test('reports a storage failure instead of throwing', async () => {
    vi.mocked(evaluate).mockRejectedValue(new Error('IDB is blocked'));

    const { result } = renderActions();

    let isSaved = true;
    await act(async () => {
      isSaved = await result.current.handleIncorrect();
    });

    expect(isSaved).toBe(false);
    expect(notification.add).toHaveBeenCalledWith({
      text: 'Could not save evaluation',
      type: 'ERROR',
      description: 'IDB is blocked',
    });
  });

  test('ignores a second call while the first one is in flight', async () => {
    let resolveEvaluation: () => void = () => {};
    vi.mocked(evaluate).mockReturnValue(new Promise<void>((resolve) => {
      resolveEvaluation = resolve;
    }));

    const { result } = renderActions();

    let firstResult = false;
    let secondResult = true;

    await act(async () => {
      const first = result.current.handleCorrect();
      const second = result.current.handleCorrect();

      expect(evaluate).toHaveBeenCalledTimes(1);

      resolveEvaluation();
      [firstResult, secondResult] = await Promise.all([first, second]);
    });

    expect(evaluate).toHaveBeenCalledTimes(1);
    expect(firstResult).toBe(true);
    expect(secondResult).toBe(false);
  });

  test('does nothing without a current item', async () => {
    const { result } = renderActions(null);

    let isSaved = true;
    await act(async () => {
      isSaved = await result.current.handleCorrect();
    });

    expect(isSaved).toBe(false);
    expect(evaluate).not.toHaveBeenCalled();
  });
});
