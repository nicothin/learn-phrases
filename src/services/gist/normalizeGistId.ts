const GIST_ID_PATTERN = /^[0-9a-f]{16,64}$/i;

const getLastPathSegment = (value: string): string => {
  const [path = ''] = value.split(/[?#]/);
  const segments = path.split('/').filter(Boolean);

  return segments.at(-1) ?? '';
};

/**
 * Accepts a raw gist id or a gist URL and returns the id.
 * Returns null when the value does not look like a gist id.
 */
export const normalizeGistId = (raw: string): string | null => {
  const value = raw.trim();

  if (!value) return null;

  const candidate = value.includes('/') ? getLastPathSegment(value) : value;

  return GIST_ID_PATTERN.test(candidate) ? candidate : null;
};
