import type { ReactNode } from 'react';

export type InputCheckboxProps = {
  name: string;
  description?: string | ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  className?: string;
  onChange?: (value: boolean) => void;
  children?: ReactNode;
};
