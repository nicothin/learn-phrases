import { IMPORT_ERROR_CODE } from '../../domain/constants';
import {
  checkVersionCompatibility,
  formatImportSummary,
  makeImportError,
  planBackupImport,
} from '../../domain/import';
import type { ImportError } from '../../domain/types';
import type { Log } from '../../types';
import { version } from '../../../package.json';
import { exportBackup } from '../fileService';
import { validateJson } from '../jsonValidation';
import { NOTIFICATION_TYPE } from '../notification';
import type { NotificationPayload } from '../notification';
import { getErrorMessage } from '../../shared/helpers';
import { useStore } from '../store';
import { applyImport } from '../store/commands';

const BACKUP_FILENAME_SUFFIX = 'backup_before_import';

const toImportError = (log: Log): ImportError => (
  makeImportError(IMPORT_ERROR_CODE.VALIDATION, log.message, { details: log.details })
);

const toErrorNotification = (log: Log): NotificationPayload => ({
  text: log.message,
  type: NOTIFICATION_TYPE.ERROR,
  description: log.details,
});

const buildSuccessDescription = (
  versionMessage: string | undefined,
  translationConflicts: number,
): string | undefined => {
  const parts = [
    versionMessage,
    translationConflicts > 0
      ? `${translationConflicts} translation conflict(s): existing translations were kept.`
      : undefined,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(' ') : undefined;
};

/**
 * Validates a backup, merges it into the current data and notifies about the outcome.
 * Shared by file import in Admin and gist import in Settings.
 */
export const importBackupFromText = async (text: string): Promise<NotificationPayload[]> => {
  try {
    const validation = validateJson(text);

    if (!validation.data) {
      return validation.log.map(toErrorNotification);
    }

    const versionCheck = checkVersionCompatibility({
      fileVersion: validation.data.meta.version,
      currentVersion: version,
    });

    if (!versionCheck.ok) {
      return [{
        text: 'Import rejected',
        type: NOTIFICATION_TYPE.ERROR,
        description: versionCheck.message,
      }];
    }

    const { meanings, phrases } = useStore.getState();
    const plan = planBackupImport({
      data: validation.data,
      currentMeanings: Object.values(meanings),
      currentPhrases: Object.values(phrases),
    });
    const errors = [...validation.log.map(toImportError), ...plan.errors];

    exportBackup({ filenameSuffix: BACKUP_FILENAME_SUFFIX });

    const result = await applyImport({ ...plan, errors });

    return [
      {
        text: `${formatImportSummary(result)}.`,
        type: NOTIFICATION_TYPE.SUCCESS,
        description: buildSuccessDescription(
          versionCheck.message,
          result.translationConflicts,
        ),
      },
      ...result.errors.map((error) => ({
        text: error.message,
        type: NOTIFICATION_TYPE.ERROR,
        description: error.details,
      })),
    ];
  } catch (error) {
    return [{
      text: 'Backup import failed',
      type: NOTIFICATION_TYPE.ERROR,
      description: getErrorMessage(error),
    }];
  }
};
