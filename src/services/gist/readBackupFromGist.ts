import { GIST_FILE_NAME } from './constants';
import { GIST_ERROR_CODE, GistError, isGistError } from './errors';
import { mapGistError } from './mapGistError';
import type { GistApi } from './types';

export type ReadBackupArgs = {
  api: GistApi;
  gistId: string;
  fetchRaw?: (url: string) => Promise<string>;
};

const fetchRawFile = async (url: string): Promise<string> => {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new GistError(
        GIST_ERROR_CODE.RESPONSE,
        `GitHub returned ${response.status} while downloading the gist file.`,
      );
    }

    return await response.text();
  } catch (error) {
    if (isGistError(error)) throw error;

    throw new GistError(GIST_ERROR_CODE.NETWORK, 'Could not download the gist file.');
  }
};

export const readBackupFromGist = async ({
  api,
  gistId,
  fetchRaw = fetchRawFile,
}: ReadBackupArgs): Promise<string> => {
  let snapshot;

  try {
    snapshot = await api.get(gistId);
  } catch (error) {
    throw mapGistError(error);
  }

  const file = snapshot.files[GIST_FILE_NAME];

  if (!file) {
    throw new GistError(
      GIST_ERROR_CODE.FILE_NOT_FOUND,
      `The gist has no ${GIST_FILE_NAME} file.`,
    );
  }

  if (file.truncated) {
    if (!file.rawUrl) {
      throw new GistError(
        GIST_ERROR_CODE.RESPONSE,
        'GitHub returned a truncated gist file without a raw URL.',
      );
    }

    return fetchRaw(file.rawUrl);
  }

  return file.content ?? '';
};
