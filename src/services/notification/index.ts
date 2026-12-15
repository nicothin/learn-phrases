import { notificationStore } from './notificationStore';
import type { NotificationPayload } from './types';

export type { NotificationPayload };
export { NOTIFICATION_TYPE } from './constants';

export const notification = {
  add(payload: NotificationPayload): void {
    notificationStore.add(payload);
  },
};
