import {
  forwardRef,
  useImperativeHandle,
  useState,
  useCallback,
  type ReactNode,
  type Ref,
} from 'react';

import './CarouselSlider.css';

export interface CarouselSliderProps<T> {
  items: T[];
  renderItem: (item: T) => ReactNode;
  className?: string;
  onGoToNext?: (current: T, next: T | null) => void;
  onGoToPrev?: (current: T, prev: T | null) => void;
  onIndexChange?: (index: number) => void;
  activeIndex?: number;
  loop?: boolean;
}

export interface CarouselSliderHandle<T = unknown> {
  goToNext: () => T | undefined;
  goToPrev: () => T | undefined;
  goToIndex: (index: number) => T | undefined;
  readonly activeIndex: number;
  readonly canGoNext: boolean;
  readonly canGoPrev: boolean;
  readonly currentItem: T;
}

const clampIndex = (index: number, length: number): number => (
  Math.min(Math.max(index, 0), Math.max(0, length - 1))
);

function CarouselSliderInner<T>(
  props: CarouselSliderProps<T>,
  ref: Ref<CarouselSliderHandle<T>>,
) {
  const {
    items,
    renderItem,
    className,
    onGoToNext,
    onGoToPrev,
    onIndexChange,
    activeIndex: controlledIndex,
    loop = true,
  } = props;

  const [uncontrolledIndex, setUncontrolledIndex] = useState(0);

  const actualIndex = clampIndex(controlledIndex ?? uncontrolledIndex, items.length);
  const prevIndex = getPrevIndex(actualIndex, items.length, loop);
  const nextIndex = getNextIndex(actualIndex, items.length, loop);

  const currentItem = items[actualIndex];
  const prevItem = prevIndex !== null ? items[prevIndex] : undefined;
  const nextItem = nextIndex !== null ? items[nextIndex] : undefined;

  const applyIndex = useCallback((index: number) => {
    if (controlledIndex === undefined) {
      setUncontrolledIndex(index);
    }

    onIndexChange?.(index);
  }, [controlledIndex, onIndexChange]);

  const goToNext = useCallback(() => {
    if (items.length === 0) return undefined;
    if (!loop && actualIndex >= items.length - 1) return undefined;

    const nextIndexResult = (actualIndex + 1) % items.length;
    const current = items[actualIndex];
    const next = items[nextIndexResult];

    if (current === undefined || next === undefined) return undefined;

    applyIndex(nextIndexResult);
    onGoToNext?.(current, next);

    return next;
  }, [items, loop, actualIndex, applyIndex, onGoToNext]);

  const goToPrev = useCallback(() => {
    if (items.length === 0) return undefined;
    if (!loop && actualIndex <= 0) return undefined;

    const prevIndexResult = (actualIndex - 1 + items.length) % items.length;
    const current = items[actualIndex];
    const prev = items[prevIndexResult];

    if (current === undefined || prev === undefined) return undefined;

    applyIndex(prevIndexResult);
    onGoToPrev?.(current, prev);

    return prev;
  }, [items, loop, actualIndex, applyIndex, onGoToPrev]);

  const goToIndex = useCallback((index: number) => {
    if (items.length === 0) return undefined;

    const nextIndexResult = clampIndex(index, items.length);

    if (nextIndexResult !== actualIndex) {
      applyIndex(nextIndexResult);
    }

    return items[nextIndexResult];
  }, [items, actualIndex, applyIndex]);

  useImperativeHandle(
    ref,
    () => ({
      goToNext,
      goToPrev,
      goToIndex,
      get activeIndex() { return actualIndex; },
      get canGoNext() {
        if (items.length === 0) return false;
        return loop ? true : actualIndex < items.length - 1;
      },
      get canGoPrev() {
        if (items.length === 0) return false;
        return loop ? true : actualIndex > 0;
      },
      get currentItem() { return items[actualIndex] as T; },
    } as CarouselSliderHandle<T>),
    [goToNext, goToPrev, goToIndex, items, loop, actualIndex],
  );

  return (
    <div className={`carousel-slider${className ? ` ${className}` : ''}`}>
      <div key={`prev-${actualIndex}`} className="carousel-slider__slide carousel-slider__slide--prev">
        {prevItem !== undefined && renderItem(prevItem)}
      </div>
      <div key={`current-${actualIndex}`} className="carousel-slider__slide carousel-slider__slide--current">
        {currentItem !== undefined && renderItem(currentItem)}
      </div>
      <div key={`next-${actualIndex}`} className="carousel-slider__slide carousel-slider__slide--next">
        {nextItem !== undefined && renderItem(nextItem)}
      </div>
    </div>
  );
}

function getPrevIndex(
  activeIndex: number,
  length: number,
  loop: boolean,
): number | null {
  if (length === 0) return null;
  if (activeIndex === 0) return loop ? length - 1 : null;
  return activeIndex - 1;
}

function getNextIndex(
  actualIndex: number,
  length: number,
  loop: boolean,
): number | null {
  if (length === 0) return null;
  if (actualIndex >= length - 1) return loop ? 0 : null;
  return actualIndex + 1;
}

export const CarouselSlider = forwardRef(CarouselSliderInner) as <T>(
  props: CarouselSliderProps<T> & { ref?: Ref<CarouselSliderHandle<T>> },
) => ReactNode;
