import type { LearningItem } from '../types';

export type PendingAction = 'save' | 'load' | null;

export type UseLearningSessionResult = {
  sessionId: string | null;
  items: LearningItem[];
  isLoading: boolean;
  refresh: () => Promise<void>;
};

export type Theme = 'light' | 'dark';
