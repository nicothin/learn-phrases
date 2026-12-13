import { GIST_URL_PREFIX } from './constants';
import { mapGistError } from './mapGistError';
import type { GistApi } from './types';

export type SaveBackupArgs = {
  api: GistApi;
  content: string;
  gistId?: string;
};

export type SavedGist = {
  gistId: string;
  htmlUrl: string;
};

export const saveBackupToGist = async ({
  api,
  content,
  gistId,
}: SaveBackupArgs): Promise<SavedGist> => {
  try {
    const snapshot = gistId
      ? await api.update(gistId, content)
      : await api.create(content);

    return {
      gistId: snapshot.id,
      htmlUrl: snapshot.htmlUrl ?? `${GIST_URL_PREFIX}${snapshot.id}`,
    };
  } catch (error) {
    throw mapGistError(error);
  }
};
