import type { ReactNode } from 'react';

export type TagProps = {
  children: ReactNode;
  onClick?: () => void;
  onClose?: () => void;
  disabled?: boolean;
  className?: string;
  [x: string]: unknown;
};
