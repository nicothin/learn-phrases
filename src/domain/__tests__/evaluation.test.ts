import { describe, expect, test } from 'vitest';

import { computeEvaluation } from '../evaluation';
import {
  MAX_KNOWLEDGE_LEVEL,
  MIN_KNOWLEDGE_LEVEL,
  MS_PER_DAY,
  REPEAT_INTERVALS_DAYS,
} from '../../constants';
import type { KnowledgeLevel } from '../../types';
import { makeMeaning } from '../../test/factories';

const NOW = 1_700_000_000_000;

const evaluateCorrect = (knowledgeLvl: KnowledgeLevel) => computeEvaluation({
  meaning: makeMeaning({ knowledgeLvl }),
  result: 'correct',
  now: NOW,
});

describe('computeEvaluation', () => {
  test('keeps the phrase timestamp in sync with the meaning', () => {
    const { meaningPatch, phrasePatch } = evaluateCorrect(3);

    expect(meaningPatch.lastShowTimestamp).toBe(NOW);
    expect(phrasePatch.lastShownTimestamp).toBe(NOW);
  });

  test('does not mutate the source meaning', () => {
    const meaning = makeMeaning({ knowledgeLvl: 4 });

    computeEvaluation({ meaning, result: 'correct', now: NOW });

    expect(meaning.knowledgeLvl).toBe(4);
    expect(meaning.showAfterTimestamp).toBe(0);
    expect(meaning.lastShowTimestamp).toBeUndefined();
  });

  test('raises the level by one on a correct answer', () => {
    expect(evaluateCorrect(1).meaningPatch.knowledgeLvl).toBe(2);
    expect(evaluateCorrect(7).meaningPatch.knowledgeLvl).toBe(MAX_KNOWLEDGE_LEVEL);
  });

  test('caps the level at the maximum', () => {
    expect(evaluateCorrect(MAX_KNOWLEDGE_LEVEL).meaningPatch.knowledgeLvl)
      .toBe(MAX_KNOWLEDGE_LEVEL);
  });

  test('schedules the next show with the interval of the new level', () => {
    for (const level of [1, 2, 3, 4, 5, 6, 7] as const) {
      const { meaningPatch } = evaluateCorrect(level);
      const expectedInterval = REPEAT_INTERVALS_DAYS[level]! * MS_PER_DAY;

      expect(meaningPatch.knowledgeLvl).toBe(level + 1);
      expect(meaningPatch.showAfterTimestamp).toBe(NOW + expectedInterval);
    }
  });

  test('uses the maximum interval when already at the top level', () => {
    const { meaningPatch } = evaluateCorrect(MAX_KNOWLEDGE_LEVEL);
    const lastInterval = REPEAT_INTERVALS_DAYS[REPEAT_INTERVALS_DAYS.length - 1]!;

    expect(meaningPatch.showAfterTimestamp).toBe(NOW + lastInterval * MS_PER_DAY);
  });

  test('drops the level by one on a wrong answer', () => {
    const { meaningPatch } = computeEvaluation({
      meaning: makeMeaning({ knowledgeLvl: 5 }),
      result: 'incorrect',
      now: NOW,
    });

    expect(meaningPatch.knowledgeLvl).toBe(4);
  });

  test('floors the level at the minimum and shows the card again now', () => {
    const { meaningPatch } = computeEvaluation({
      meaning: makeMeaning({ knowledgeLvl: MIN_KNOWLEDGE_LEVEL }),
      result: 'incorrect',
      now: NOW,
    });

    expect(meaningPatch.knowledgeLvl).toBe(MIN_KNOWLEDGE_LEVEL);
    expect(meaningPatch.showAfterTimestamp).toBe(NOW);
  });

  test('shows a wrong answer again immediately at any level', () => {
    for (const level of [2, 4, 8] as const) {
      const { meaningPatch } = computeEvaluation({
        meaning: makeMeaning({ knowledgeLvl: level }),
        result: 'incorrect',
        now: NOW,
      });

      expect(meaningPatch.showAfterTimestamp).toBe(NOW);
    }
  });

  test('covers every interval exactly once', () => {
    expect([...REPEAT_INTERVALS_DAYS]).toHaveLength(MAX_KNOWLEDGE_LEVEL);

    for (let level = 1; level <= MAX_KNOWLEDGE_LEVEL; level += 1) {
      expect(REPEAT_INTERVALS_DAYS[level - 1]).toBeDefined();
    }
  });
});
