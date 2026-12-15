import type { ReactNode } from 'react';

import type { ButtonProps } from '../Button/types';

export type DropButtonProps = {
  buttonContent: ReactNode;
  direction?: 'right-top' | 'left-top';
  className?: string;
  buttonClassName?: string;
  buttonVariant?: ButtonProps['variant'];
  buttonCircle?: boolean;
  closeOnMouseLeaveDrop?: boolean;
  closeOnClickOutside?: boolean;
  title?: string;
  children?: ReactNode;
};
