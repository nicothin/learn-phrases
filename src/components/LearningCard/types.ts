import type { LearningItem } from '../../types';

export type LearningCardMode = 'direct' | 'reverse' | 'mixed';

export type LearningCardProps = {
  item: LearningItem;
  mode?: LearningCardMode;
  evaluation?: 'correct' | 'incorrect' | null;
};
