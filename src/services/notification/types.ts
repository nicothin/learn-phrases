import type { ReactNode } from 'react';

export const NOTIFICATION_TYPE = {
  SUCCESS: 'SUCCESS',
  ERROR: 'ERROR',
} as const;

export type NOTIFICATION_TYPE = (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

export type NotificationPayload = {
  text: string;
  type?: NOTIFICATION_TYPE;
  description?: string | ReactNode;
  duration?: number;
};

export type NotificationItem = NotificationPayload & {
  id: number;
};
