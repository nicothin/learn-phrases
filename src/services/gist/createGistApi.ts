import { Octokit } from '@octokit/core';

import { GIST_DESCRIPTION, GIST_FILE_NAME } from './constants';
import { GIST_ERROR_CODE, GistError } from './errors';
import type { GistApi, GistFile, GistSnapshot } from './types';

type UnknownRecord = Record<string, unknown>;

const isObject = (value: unknown): value is UnknownRecord => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);

const toStringOrUndefined = (value: unknown): string | undefined => (
  typeof value === 'string' ? value : undefined
);

const toGistFile = (raw: unknown): GistFile => {
  if (!isObject(raw)) return {};

  return {
    content: toStringOrUndefined(raw.content),
    truncated: raw.truncated === true,
    rawUrl: toStringOrUndefined(raw.raw_url),
  };
};

const toFiles = (raw: unknown): Record<string, GistFile> => {
  if (!isObject(raw)) return {};

  return Object.fromEntries(
    Object.entries(raw).map(([name, file]) => [name, toGistFile(file)]),
  );
};

const toSnapshot = (raw: unknown): GistSnapshot => {
  if (!isObject(raw) || typeof raw.id !== 'string') {
    throw new GistError(GIST_ERROR_CODE.RESPONSE, 'GitHub returned an unexpected gist response.');
  }

  return {
    id: raw.id,
    htmlUrl: toStringOrUndefined(raw.html_url),
    files: toFiles(raw.files),
  };
};

const buildFiles = (content: string) => ({
  [GIST_FILE_NAME]: { content },
});

export const createGistApi = (token: string): GistApi => {
  const octokit = new Octokit({ auth: token });

  return {
    create: async (content) => {
      const response = await octokit.request('POST /gists', {
        description: GIST_DESCRIPTION,
        public: false,
        files: buildFiles(content),
      });

      return toSnapshot(response.data);
    },

    update: async (gistId, content) => {
      const response = await octokit.request('PATCH /gists/{gist_id}', {
        gist_id: gistId,
        files: buildFiles(content),
      });

      return toSnapshot(response.data);
    },

    get: async (gistId) => {
      const response = await octokit.request('GET /gists/{gist_id}', {
        gist_id: gistId,
      });

      return toSnapshot(response.data);
    },
  };
};
