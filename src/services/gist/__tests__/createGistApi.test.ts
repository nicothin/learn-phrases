import { beforeEach, describe, expect, test, vi } from 'vitest';

import { GIST_ERROR_CODE } from '../constants';
import { createGistApi } from '../createGistApi';

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock('@octokit/core', () => ({
  Octokit: class {
    request = requestMock;
  },
}));

describe('createGistApi', () => {
  beforeEach(() => {
    requestMock.mockReset();
  });

  test('creates a secret gist with the fixed file name', async () => {
    requestMock.mockResolvedValue({
      data: { id: 'abc', html_url: 'https://gist.github.com/abc', files: {} },
    });
    const api = createGistApi('token');

    const snapshot = await api.create('{"meanings":[]}');

    expect(requestMock).toHaveBeenCalledWith('POST /gists', {
      description: 'Learn Phrases backup',
      public: false,
      files: { 'learn-phrases.json': { content: '{"meanings":[]}' } },
    });
    expect(snapshot).toEqual({
      id: 'abc',
      htmlUrl: 'https://gist.github.com/abc',
      files: {},
    });
  });

  test('updates the fixed file in an existing gist', async () => {
    requestMock.mockResolvedValue({ data: { id: 'abc', files: {} } });
    const api = createGistApi('token');

    await api.update('gist-id', '{}');

    expect(requestMock).toHaveBeenCalledWith('PATCH /gists/{gist_id}', {
      gist_id: 'gist-id',
      files: { 'learn-phrases.json': { content: '{}' } },
    });
  });

  test('maps gist files from the api response', async () => {
    requestMock.mockResolvedValue({
      data: {
        id: 'abc',
        files: {
          'learn-phrases.json': {
            content: '{"meanings":[',
            truncated: true,
            raw_url: 'https://gist.githubusercontent.com/raw',
          },
          empty: null,
        },
      },
    });
    const api = createGistApi('token');

    const snapshot = await api.get('gist-id');

    expect(requestMock).toHaveBeenCalledWith('GET /gists/{gist_id}', { gist_id: 'gist-id' });
    expect(snapshot.files['learn-phrases.json']).toEqual({
      content: '{"meanings":[',
      truncated: true,
      rawUrl: 'https://gist.githubusercontent.com/raw',
    });
    expect(snapshot.files.empty).toEqual({});
  });

  test('rejects an unexpected response', async () => {
    requestMock.mockResolvedValue({ data: { files: {} } });
    const api = createGistApi('token');

    await expect(api.get('gist-id'))
      .rejects.toMatchObject({ code: GIST_ERROR_CODE.RESPONSE });
  });
});
