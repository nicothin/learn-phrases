import type { ErrorCode } from './types';

export class DomainError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

export const isDomainError = (error: unknown): error is DomainError => (
  error instanceof DomainError
);
