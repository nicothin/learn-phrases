import { useState } from 'react';

import { importBackupFromText } from '../services/backupImport';
import { getExportJson } from '../services/fileService';
import { NOTIFICATION_TYPE, notification } from '../services/notification';
import { useStore } from '../services/store';

type PendingAction = 'save' | 'load' | null;

const getErrorMessage = (error: unknown): string => (
  error instanceof Error ? error.message : 'Unknown error'
);

const notifyError = (text: string, error: unknown): void => {
  notification.add({
    text,
    type: NOTIFICATION_TYPE.ERROR,
    description: getErrorMessage(error),
  });
};

const notifyMissingSetting = (text: string, description: string): void => {
  notification.add({
    text,
    type: NOTIFICATION_TYPE.ERROR,
    description,
  });
};

export const useGistSync = () => {
  const settings = useStore((state) => state.settings);
  const updateSettings = useStore((state) => state.updateSettings);
  const [pending, setPending] = useState<PendingAction>(null);

  const saveToGist = async () => {
    const { githubToken, gistId } = settings;

    if (!githubToken) {
      notifyMissingSetting('Token is required', 'Paste a GitHub token in Settings.');
      return;
    }

    setPending('save');

    try {
      const { createGistApi, saveBackupToGist } = await import('../services/gist');
      const saved = await saveBackupToGist({
        api: createGistApi(githubToken),
        content: getExportJson(),
        gistId: gistId || undefined,
      });

      await updateSettings({ gistId: saved.gistId });

      notification.add({
        text: 'Backup saved to gist',
        type: NOTIFICATION_TYPE.SUCCESS,
        description: (
          <a href={saved.htmlUrl} target="_blank" rel="noreferrer noopener">Open gist</a>
        ),
      });
    } catch (error) {
      notifyError('Could not save to gist', error);
    } finally {
      setPending(null);
    }
  };

  const loadFromGist = async () => {
    const { githubToken, gistId } = settings;

    if (!githubToken) {
      notifyMissingSetting('Token is required', 'Paste a GitHub token in Settings.');
      return;
    }

    if (!gistId) {
      notifyMissingSetting('Gist ID is required', 'Paste a gist ID or a gist URL in Settings.');
      return;
    }

    setPending('load');

    try {
      const { createGistApi, readBackupFromGist } = await import('../services/gist');
      const text = await readBackupFromGist({
        api: createGistApi(githubToken),
        gistId,
      });
      const notifications = await importBackupFromText(text);

      notifications.forEach((payload) => notification.add(payload));
    } catch (error) {
      notifyError('Could not load from gist', error);
    } finally {
      setPending(null);
    }
  };

  return {
    isBusy: pending !== null,
    pending,
    saveToGist,
    loadFromGist,
  };
};
