import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getSettings } from '../../db/settingsRepo';
import { repository } from '../../repository';
import { useStore } from '..';
import type { Meaning } from '../../../types';

vi.mock('../../repository', () => ({
  repository: {
    getAllMeanings: vi.fn(),
    getAllPhrases: vi.fn(),
  },
}));

vi.mock('../../db/settingsRepo', () => ({
  getSettings: vi.fn(),
  saveSettings: vi.fn(),
  toUserSettings: vi.fn(),
}));

const MEANING: Meaning = {
  id: 'meaning-1',
  lemma: 'run',
  translation: 'бежать',
  pos: 'verb',
  cefrLevel: 'A1',
  exampleIds: [],
  knowledgeLvl: 1,
};

const resetStore = (): void => {
  useStore.setState({
    meanings: {},
    phrases: {},
    settings: { githubToken: '', gistId: '', preferredTheme: 'system' },
    isHydrated: false,
    isHydrating: false,
    hydrateError: null,
  });
};

const mockEmptyStorage = (): void => {
  vi.mocked(repository.getAllMeanings).mockResolvedValue([]);
  vi.mocked(repository.getAllPhrases).mockResolvedValue([]);
  vi.mocked(getSettings).mockResolvedValue(undefined);
};

describe('hydrate', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resetStore();
    mockEmptyStorage();
  });

  test('fills the store from storage', async () => {
    vi.mocked(repository.getAllMeanings).mockResolvedValue([MEANING]);

    await useStore.getState().hydrate();

    expect(useStore.getState().isHydrated).toBe(true);
    expect(useStore.getState().hydrateError).toBeNull();
    expect(useStore.getState().meanings[MEANING.id]).toEqual(MEANING);
  });

  test('keeps the error message when storage fails', async () => {
    vi.mocked(repository.getAllMeanings).mockRejectedValue(new Error('IDB is blocked'));

    await useStore.getState().hydrate();

    expect(useStore.getState().isHydrated).toBe(false);
    expect(useStore.getState().isHydrating).toBe(false);
    expect(useStore.getState().hydrateError).toBe('IDB is blocked');
  });

  test('reports an unknown error as is', async () => {
    vi.mocked(repository.getAllMeanings).mockRejectedValue('worse than an exception');

    await useStore.getState().hydrate();

    expect(useStore.getState().hydrateError).toBe('Unknown error');
  });

  test('hydrates after a retry', async () => {
    vi.mocked(repository.getAllMeanings).mockRejectedValueOnce(new Error('IDB is blocked'));
    await useStore.getState().hydrate();

    await useStore.getState().hydrate();

    expect(useStore.getState().isHydrated).toBe(true);
    expect(useStore.getState().hydrateError).toBeNull();
  });

  test('ignores a concurrent call', async () => {
    await Promise.all([
      useStore.getState().hydrate(),
      useStore.getState().hydrate(),
    ]);

    expect(repository.getAllMeanings).toHaveBeenCalledTimes(1);
  });

  test('does nothing when already hydrated', async () => {
    useStore.setState({ isHydrated: true });

    await useStore.getState().hydrate();

    expect(repository.getAllMeanings).not.toHaveBeenCalled();
  });
});
