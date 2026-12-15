import type { ExportData, Log } from '../../types';

export type JsonValidationResult = {
  data: ExportData | null;
  log: Log[];
};
