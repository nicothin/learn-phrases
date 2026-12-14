import { useState } from 'react';

import { Button, InputText } from '@shared/components';
import { LayoutText } from '@shared/layouts/LayoutText/LayoutText';
import { useStore } from '../../services/store';
import { normalizeGistId } from '../../services/gist/normalizeGistId';
import { NOTIFICATION_TYPE, notification } from '../../services/notification';
import { getErrorMessage } from '@shared/helpers';

import './Settings.css';

const GITHUB_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Learn%20Phrases';

export function Settings() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);

  const [token, setToken] = useState(settings.githubToken);
  const [gistId, setGistId] = useState(settings.gistId);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveSettings = async () => {
    const nextToken = token.trim();
    const rawGistId = gistId.trim();
    const nextGistId = rawGistId ? normalizeGistId(rawGistId) : '';

    if (nextGistId === null) {
      notification.add({
        text: 'Invalid gist ID',
        type: NOTIFICATION_TYPE.ERROR,
        description: 'Paste a gist ID or a gist URL.',
      });

      return;
    }

    setIsSaving(true);

    try {
      await updateSettings({ githubToken: nextToken, gistId: nextGistId });

      setToken(nextToken);
      setGistId(nextGistId);

      notification.add({ text: 'Settings saved', type: NOTIFICATION_TYPE.SUCCESS });
    } catch (error) {
      notification.add({
        text: 'Could not save settings',
        type: NOTIFICATION_TYPE.ERROR,
        description: getErrorMessage(error),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <LayoutText className="settings">
      <h1>Settings</h1>

      <p className="text-secondary">
        Settings are stored in this browser only. After the token is saved, round gist
        buttons appear in the Admin header.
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
                Classic personal access token with only the <code>gist</code> scope: it can
                read and write your gists and nothing else.{' '}
                <a href={GITHUB_TOKEN_URL} target="_blank" rel="noreferrer">Create a token</a>.
                Stored in this browser without encryption, never sent anywhere except
                api.github.com. Revoke it on GitHub when you no longer need sync.{' '}
                <a
                  href="https://github.com/nicothin/learn-phrases/blob/master/docs/security.md"
                  target="_blank"
                  rel="noreferrer"
                >
                  Threat model
                </a>.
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
          <Button variant="secondary" disabled={isSaving} onClick={handleSaveSettings}>
            {isSaving ? 'Saving settings...' : 'Save settings'}
          </Button>
        </div>
      </section>
    </LayoutText>
  );
}
