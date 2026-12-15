import type { ReactNode } from 'react';

export type DatePickerProps = {
  name: string;
  value: number | undefined;
  label?: string | ReactNode;
  placeholder?: string;
  className?: string;
  onChange?: (value: number | undefined) => void;
};
