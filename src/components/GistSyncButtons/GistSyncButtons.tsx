import { Button, Icon } from '@shared/components';
import { useGistSync } from '../../hooks/useGistSync';
import { useStore } from '../../services/store';

type GistSyncButtonsProps = {
  className?: string;
};

export const GistSyncButtons = ({ className }: GistSyncButtonsProps) => {
  const githubToken = useStore((state) => state.settings.githubToken);
  const { isBusy, saveToGist, loadFromGist } = useGistSync();

  if (!githubToken) return null;

  return (
    <div className={className}>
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
