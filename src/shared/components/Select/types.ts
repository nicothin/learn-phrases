import type { ReactNode } from 'react';

export type SelectOption = {
  value: string;
  label: string | ReactNode;
};

export type SelectProps = {
  name: string;
  label?: string;
  description?: string | ReactNode;
  options: SelectOption[];
  initialValue?: SelectOption['value'];
  className?: string;
  onChange?: (value: SelectOption['value']) => void;
  children?: ReactNode;
};
