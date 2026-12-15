import type { ReactNode } from 'react';

export type RadioOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type CellWidth = {
  min: string;
  max?: string;
};

export type RadioButtonsProps = {
  name: string;
  value: string;
  options: RadioOption[];
  label?: string | ReactNode;
  cellWidth?: string | CellWidth;
  className?: string;
  onChange?: (value: string) => void;
};
