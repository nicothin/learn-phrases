import { useStore } from '../store';
import type { ExportData } from '../../types';
import { version } from '../../../package.json';
import { formatTimestamp } from './helpers/formatTimestamp';

export type ExportOptions = {
  filenameSuffix?: string;
};

const buildFilename = (date: Date, filenameSuffix?: string): string => {
  const suffix = filenameSuffix ? `_${filenameSuffix}` : '';

  return `learn-phrases_${formatTimestamp(date)}${suffix}.json`;
};

export const getExportJson = (): string => {
  const { meanings, phrases } = useStore.getState();

  const data: ExportData = {
    meta: { version, kind: 'backup' },
    meanings: Object.values(meanings),
    phrases: Object.values(phrases),
  };

  return JSON.stringify(data, null, 2);
};

export const exportBackup = ({ filenameSuffix }: ExportOptions = {}): void => {
  const json = getExportJson();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = buildFilename(new Date(), filenameSuffix);
  anchor.click();

  URL.revokeObjectURL(url);
};
