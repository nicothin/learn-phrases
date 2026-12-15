import type { ReactNode } from 'react';

export type InputTextProps = {
  name: string;
  size?: 'lg';
  label?: string;
  description?: string | ReactNode;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
  errorMessage?: string | ReactNode;
  required?: boolean;
  checkValidity?: boolean;
  standard?: boolean;
  onChange?: (value: string) => void;
  maxLength?: number;
};

export type InputTextHandle = {
  focus: () => void;
};
