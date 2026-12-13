import { useState } from 'react';

import { Button, InputText } from '@shared/components';
import { LayoutText } from '@shared/layouts/LayoutText/LayoutText';
import { useStore } from '../../services/store';
import { getExportJson } from '../../services/fileService';
import { importBackupFromText } from '../../services/backupImport';
import { normalizeGistId } from '../../services/gist/normalizeGistId';
import { NOTIFICATION_TYPE, notification } from '../../services/notification';

import './Settings.css';

const GITHUB_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Learn%20Phrases';

type PendingAction = 'save' | 'upload' | 'download' | null;

type PersistedSettings = {
  token: string;
  gistId: string;
};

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

export function Settings() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);

  const [token, setToken] = useState(settings.githubToken);
  const [gistId, setGistId] = useState(settings.gistId);
  const [pending, setPending] = useState<PendingAction>(null);

  const isBusy = pending !== null;

  const persistSettings = async (): Promise<PersistedSettings | null> => {
    const nextToken = token.trim();
    const rawGistId = gistId.trim();
    const nextGistId = rawGistId ? normalizeGistId(rawGistId) : '';

    if (nextGistId === null) {
      notification.add({
        text: 'Invalid gist ID',
        type: NOTIFICATION_TYPE.ERROR,
        description: 'Paste a gist ID or a gist URL.',
      });

      return null;
    }

    await updateSettings({ githubToken: nextToken, gistId: nextGistId });

    setToken(nextToken);
    setGistId(nextGistId);

    return { token: nextToken, gistId: nextGistId };
  };

  const handleSaveSettings = async () => {
    setPending('save');

    try {
      const persisted = await persistSettings();

      if (!persisted) return;

      notification.add({ text: 'Settings saved', type: NOTIFICATION_TYPE.SUCCESS });
    } catch (error) {
      notifyError('Could not save settings', error);
    } finally {
      setPending(null);
    }
  };

  const handleUpload = async () => {
    if (!token.trim()) {
      notification.add({
        text: 'Token is required',
        type: NOTIFICATION_TYPE.ERROR,
        description: 'Paste a GitHub token before saving to a gist.',
      });

      return;
    }

    setPending('upload');

    try {
      const persisted = await persistSettings();

      if (!persisted) return;

      const { createGistApi, saveBackupToGist } = await import('../../services/gist');
      const saved = await saveBackupToGist({
        api: createGistApi(persisted.token),
        content: getExportJson(),
        gistId: persisted.gistId || undefined,
      });

      await updateSettings({ gistId: saved.gistId });
      setGistId(saved.gistId);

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

  const handleDownload = async () => {
    if (!token.trim()) {
      notification.add({
        text: 'Token is required',
        type: NOTIFICATION_TYPE.ERROR,
        description: 'Paste a GitHub token before loading from a gist.',
      });

      return;
    }

    setPending('download');

    try {
      const persisted = await persistSettings();

      if (!persisted) return;

      if (!persisted.gistId) {
        notification.add({
          text: 'Gist ID is required',
          type: NOTIFICATION_TYPE.ERROR,
          description: 'Paste a gist ID or a gist URL before loading.',
        });

        return;
      }

      const { createGistApi, readBackupFromGist } = await import('../../services/gist');
      const text = await readBackupFromGist({
        api: createGistApi(persisted.token),
        gistId: persisted.gistId,
      });
      const notifications = await importBackupFromText(text);

      notifications.forEach((payload) => notification.add(payload));
    } catch (error) {
      notifyError('Could not load from gist', error);
    } finally {
      setPending(null);
    }
  };

  return (
    <LayoutText className="settings">
      <h1>Settings</h1>

      <p className="text-secondary">
        Settings are stored in this browser only. A gist is the only place data leaves
        the app, and only when you press a gist button.
      </p>

      <section className="settings__section">
        <h2>GitHub gist</h2>

        <div className="settings__form">
          <InputText
            name="github-token"
            label="GitHub token"
            value={token}
            onChange={setToken}
            placeholder="ghp_..."
            description={(
              <>
                Classic personal access token with the <code>gist</code> scope.{' '}
                <a href={GITHUB_TOKEN_URL} target="_blank" rel="noreferrer">Create a token</a>.
                Stored in this browser without encryption.
              </>
            )}
          />

          <InputText
            name="gist-id"
            label="Gist ID"
            value={gistId}
            onChange={setGistId}
            placeholder="Paste an ID or a gist URL"
            description="Leave empty to create a new secret gist. The file is always learn-phrases.json."
          />
        </div>

        <div className="settings__actions">
          <Button variant="secondary" disabled={isBusy} onClick={handleSaveSettings}>
            {pending === 'save' ? 'Saving settings...' : 'Save settings'}
          </Button>
          <Button disabled={isBusy} onClick={handleUpload}>
            {pending === 'upload' ? 'Saving to gist...' : 'Save to gist'}
          </Button>
          <Button disabled={isBusy} onClick={handleDownload}>
            {pending === 'download' ? 'Loading from gist...' : 'Load from gist'}
          </Button>
        </div>
      </section>
    </LayoutText>
  );
}
