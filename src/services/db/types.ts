import type { UserSettings } from '../../types';

export type Migration = (db: IDBDatabase, tx: IDBTransaction) => void;

export type SettingsRecord = UserSettings & {
  id: string;
};
