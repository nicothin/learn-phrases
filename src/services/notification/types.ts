import type { ReactNode } from 'react';

import { NOTIFICATION_TYPE } from './constants';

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

export type Listener = () => void;
