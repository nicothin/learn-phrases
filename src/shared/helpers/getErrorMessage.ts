const UNKNOWN_ERROR_MESSAGE = 'Unknown error';

export const getErrorMessage = (error: unknown): string => (
  error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE
);
