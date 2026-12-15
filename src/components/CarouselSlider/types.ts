import type { ReactNode } from 'react';

export type CarouselSliderProps<T> = {
  items: T[];
  renderItem: (item: T) => ReactNode;
  className?: string;
  onGoToNext?: (current: T, next: T | null) => void;
  onGoToPrev?: (current: T, prev: T | null) => void;
  onIndexChange?: (index: number) => void;
  activeIndex?: number;
  loop?: boolean;
};

export type CarouselSliderHandle<T = unknown> = {
  goToNext: () => T | undefined;
  goToPrev: () => T | undefined;
  goToIndex: (index: number) => T | undefined;
  readonly activeIndex: number;
  readonly canGoNext: boolean;
  readonly canGoPrev: boolean;
  readonly currentItem: T;
};
