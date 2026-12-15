import type { GIST_ERROR_CODE } from './constants';

export type GistErrorCode = (typeof GIST_ERROR_CODE)[keyof typeof GIST_ERROR_CODE];

export type GistFile = {
  content?: string;
  truncated?: boolean;
  rawUrl?: string;
};

export type GistSnapshot = {
  id: string;
  htmlUrl?: string;
  files: Record<string, GistFile>;
};

export type GistApi = {
  create: (content: string) => Promise<GistSnapshot>;
  update: (gistId: string, content: string) => Promise<GistSnapshot>;
  get: (gistId: string) => Promise<GistSnapshot>;
};

export type ReadBackupArgs = {
  api: GistApi;
  gistId: string;
  fetchRaw?: (url: string) => Promise<string>;
};

export type SaveBackupArgs = {
  api: GistApi;
  content: string;
  gistId?: string;
};

export type SavedGist = {
  gistId: string;
  htmlUrl: string;
};

export type UnknownRecord = Record<string, unknown>;
