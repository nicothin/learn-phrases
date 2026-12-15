import type { GistErrorCode } from './types';

export class GistError extends Error {
  readonly code: GistErrorCode;

  constructor(code: GistErrorCode, message: string) {
    super(message);
    this.name = 'GistError';
    this.code = code;
  }
}

export const isGistError = (error: unknown): error is GistError => error instanceof GistError;
