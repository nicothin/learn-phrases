import { describe, expect, test, vi } from 'vitest';

import { GIST_ERROR_CODE } from '../constants';
import { readBackupFromGist } from '../readBackupFromGist';
import { saveBackupToGist } from '../saveBackupToGist';
import type { GistApi, GistSnapshot } from '../types';

const makeSnapshot = (overrides: Partial<GistSnapshot> = {}): GistSnapshot => ({
  id: 'gist-id',
  htmlUrl: 'https://gist.github.com/gist-id',
  files: {},
  ...overrides,
});

const makeApi = (overrides: Partial<GistApi> = {}): GistApi => ({
  create: vi.fn(async () => makeSnapshot()),
  update: vi.fn(async () => makeSnapshot()),
  get: vi.fn(async () => makeSnapshot()),
  ...overrides,
});

describe('saveBackupToGist', () => {
  test('creates a gist when the id is empty', async () => {
    const api = makeApi();

    const result = await saveBackupToGist({ api, content: '{"meanings":[]}' });

    expect(api.create).toHaveBeenCalledWith('{"meanings":[]}');
    expect(api.update).not.toHaveBeenCalled();
    expect(result).toEqual({
      gistId: 'gist-id',
      htmlUrl: 'https://gist.github.com/gist-id',
    });
  });

  test('updates an existing gist', async () => {
    const api = makeApi();

    await saveBackupToGist({ api, content: '{}', gistId: 'existing-id' });

    expect(api.update).toHaveBeenCalledWith('existing-id', '{}');
    expect(api.create).not.toHaveBeenCalled();
  });

  test('falls back to a gist url when html_url is missing', async () => {
    const api = makeApi({
      create: vi.fn(async () => makeSnapshot({ id: 'abc', htmlUrl: undefined })),
    });

    const result = await saveBackupToGist({ api, content: '{}' });

    expect(result.htmlUrl).toBe('https://gist.github.com/abc');
  });

  test('maps api errors', async () => {
    const api = makeApi({
      create: vi.fn(async () => {
        throw Object.assign(new Error('Unauthorized'), { status: 401 });
      }),
    });

    await expect(saveBackupToGist({ api, content: '{}' }))
      .rejects.toMatchObject({ code: GIST_ERROR_CODE.AUTH });
  });
});

describe('readBackupFromGist', () => {
  test('returns the backup file content', async () => {
    const api = makeApi({
      get: vi.fn(async () => makeSnapshot({
        files: { 'learn-phrases.json': { content: '{"meanings":[]}' } },
      })),
    });

    const result = await readBackupFromGist({ api, gistId: 'gist-id' });

    expect(result).toBe('{"meanings":[]}');
  });

  test('fails when the backup file is missing', async () => {
    const api = makeApi({
      get: vi.fn(async () => makeSnapshot({
        files: { 'other.json': { content: '{}' } },
      })),
    });

    await expect(readBackupFromGist({ api, gistId: 'gist-id' }))
      .rejects.toMatchObject({ code: GIST_ERROR_CODE.FILE_NOT_FOUND });
  });

  test('downloads the raw file when the API response is truncated', async () => {
    const fetchRaw = vi.fn(async () => '{"meanings":[1]}');
    const api = makeApi({
      get: vi.fn(async () => makeSnapshot({
        files: {
          'learn-phrases.json': {
            content: '{"meanings":[',
            truncated: true,
            rawUrl: 'https://gist.githubusercontent.com/raw',
          },
        },
      })),
    });

    const result = await readBackupFromGist({ api, gistId: 'gist-id', fetchRaw });

    expect(fetchRaw).toHaveBeenCalledWith('https://gist.githubusercontent.com/raw');
    expect(result).toBe('{"meanings":[1]}');
  });

  test('fails when a truncated file has no raw url', async () => {
    const api = makeApi({
      get: vi.fn(async () => makeSnapshot({
        files: { 'learn-phrases.json': { truncated: true } },
      })),
    });

    await expect(readBackupFromGist({ api, gistId: 'gist-id' }))
      .rejects.toMatchObject({ code: GIST_ERROR_CODE.RESPONSE });
  });

  test('maps a missing gist to not_found', async () => {
    const api = makeApi({
      get: vi.fn(async () => {
        throw Object.assign(new Error('Not Found'), { status: 404 });
      }),
    });

    await expect(readBackupFromGist({ api, gistId: 'gist-id' }))
      .rejects.toMatchObject({ code: GIST_ERROR_CODE.NOT_FOUND });
  });

  test('maps an unknown failure to network', async () => {
    const api = makeApi({
      get: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    });

    await expect(readBackupFromGist({ api, gistId: 'gist-id' }))
      .rejects.toMatchObject({ code: GIST_ERROR_CODE.NETWORK });
  });
});
