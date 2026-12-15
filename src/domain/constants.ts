export const ERROR_CODE = {
  VALIDATION: 'validation',
  NOT_FOUND: 'not_found',
} as const;

export const IMPORT_ERROR_CODE = {
  PARSE: 'parse',
  VALIDATION: 'validation',
  DUPLICATE_ID: 'duplicate_id',
  NOT_FOUND: 'not_found',
  UNKNOWN: 'unknown',
} as const;
