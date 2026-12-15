import type { ReactNode } from 'react';

export type ConfirmProps = {
  isOpen: boolean;
  title: string;
  message?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'default';
  onConfirm: () => void;
  onCancel: () => void;
};
