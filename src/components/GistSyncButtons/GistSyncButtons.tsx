import { useLocation } from 'react-router-dom';

import { Button, Icon } from '@shared/components';
import { useGistSync } from '../../hooks/useGistSync';
import { useStore } from '../../services/store';

import './GistSyncButtons.css';

const SETTINGS_PATH = '/settings';

export const GistSyncButtons = () => {
  const githubToken = useStore((state) => state.settings.githubToken);
  const { pathname } = useLocation();
  const { isBusy, saveToGist, loadFromGist } = useGistSync();

  if (!githubToken || pathname === SETTINGS_PATH) return null;

  return (
    <div className="gist-sync">
      <Button
        circle
        variant="secondary"
        disabled={isBusy}
        title="Load from gist"
        aria-label="Load from gist"
        onClick={loadFromGist}
      >
        <Icon name="download" />
      </Button>

      <Button
        circle
        variant="secondary"
        disabled={isBusy}
        title="Save to gist"
        aria-label="Save to gist"
        onClick={saveToGist}
      >
        <Icon name="upload" />
      </Button>
    </div>
  );
};
