import { GIST_ERROR_CODE } from './constants';
import { GistError, isGistError } from './errors';

const getStatus = (error: unknown): number | undefined => {
  if (error === null || typeof error !== 'object') return undefined;

  const status = (error as { status?: unknown }).status;

  return typeof status === 'number' ? status : undefined;
};

export const mapGistError = (error: unknown): GistError => {
  if (isGistError(error)) return error;

  const status = getStatus(error);

  if (status === 401) {
    return new GistError(
      GIST_ERROR_CODE.AUTH,
      'GitHub rejected the token. Create a classic token with the gist scope and save it again.',
    );
  }

  if (status === 403) {
    return new GistError(
      GIST_ERROR_CODE.FORBIDDEN,
      'GitHub refused the request. Check the token scopes and the API rate limit.',
    );
  }

  if (status === 404) {
    return new GistError(
      GIST_ERROR_CODE.NOT_FOUND,
      'Gist not found or the token has no access to it.',
    );
  }

  if (status !== undefined) {
    return new GistError(
      GIST_ERROR_CODE.UNKNOWN,
      `GitHub request failed with status ${status}.`,
    );
  }

  return new GistError(
    GIST_ERROR_CODE.NETWORK,
    'Could not reach GitHub. Check the network connection.',
  );
};
