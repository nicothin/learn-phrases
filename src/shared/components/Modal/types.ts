import type { ReactNode } from 'react';

export type ModalProps = {
  children: ReactNode;
  onClose?: () => void;
  isOpen?: boolean;
  closable?: boolean;
  closeOnBackdropClick?: boolean;
  className?: string;
  contentClassName?: string;
  actions?: ReactNode;
  title?: ReactNode;
};
