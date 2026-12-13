export const GIST_ERROR_CODE = {
  AUTH: 'auth',
  FORBIDDEN: 'forbidden',
  NOT_FOUND: 'not_found',
  FILE_NOT_FOUND: 'file_not_found',
  RESPONSE: 'response',
  NETWORK: 'network',
  UNKNOWN: 'unknown',
} as const;

export type GistErrorCode = (typeof GIST_ERROR_CODE)[keyof typeof GIST_ERROR_CODE];

export class GistError extends Error {
  readonly code: GistErrorCode;

  constructor(code: GistErrorCode, message: string) {
    super(message);
    this.name = 'GistError';
    this.code = code;
  }
}

export const isGistError = (error: unknown): error is GistError => error instanceof GistError;
