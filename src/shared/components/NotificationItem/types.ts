import type { ReactNode } from 'react';

export type NotificationItemProps = {
  id: number;
  text: string;
  description?: string | ReactNode;
  type?: string;
  duration?: number;
};
