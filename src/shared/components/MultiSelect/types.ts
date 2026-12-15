import type { ReactNode } from 'react';

export type MultiSelectOption = {
  value: string;
  label: string;
  description?: string;
};

export type UseMultiSelectProps = {
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  initialInputValue?: string;
  searchThreshold?: number;
  debounceMs?: number;
  fallbackOptions?: MultiSelectOption[];
};

export type MultiSelectProps = {
  name: string;
  label?: string;
  description?: string | ReactNode;
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  errorMessage?: string | ReactNode;
  portalTarget?: HTMLElement | null;
  initialInputValue?: string;
  searchThreshold?: number;
  debounceMs?: number;
  fallbackOptions?: MultiSelectOption[];
  searchHint?: string;
  onTagClick?: (value: string) => void;
  autoComplete?: string;
};
