import type { ButtonHTMLAttributes } from 'react';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'secondary' | 'danger' | 'text' | 'link' | 'text-link';
  size?: 'sm' | 'xs';
  circle?: boolean;
};
