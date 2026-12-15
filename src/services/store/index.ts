import { create } from 'zustand';
import { repository } from '../repository';
import { getSettings, saveSettings, toUserSettings } from '../db/settingsRepo';
import { getErrorMessage } from '../../shared/helpers';
import type { Meaning, ExamplePhrase, UserSettings } from '../../types';

const DEFAULT_SETTINGS: UserSettings = {
  githubToken: '',
  gistId: '',
  preferredTheme: 'system',
};

interface StoreState {
  meanings: Record<string, Meaning>;
  phrases: Record<string, ExamplePhrase>;
  settings: UserSettings;
  isHydrated: boolean;
  isHydrating: boolean;
  hydrateError: string | null;
  hydrate: () => Promise<void>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  getMeaningById: (id: string) => Meaning | undefined;
  getPhraseById: (id: string) => ExamplePhrase | undefined;
}

const useStore = create<StoreState>()((set, get) => ({
  meanings: {},
  phrases: {},
  settings: { ...DEFAULT_SETTINGS },
  isHydrated: false,
  isHydrating: false,
  hydrateError: null,

  hydrate: async () => {
    if (get().isHydrated || get().isHydrating) return;

    set({ isHydrating: true, hydrateError: null });

    try {
      const [meanings, phrases, settingsRecord] = await Promise.all([
        repository.getAllMeanings(),
        repository.getAllPhrases(),
        getSettings(),
      ]);

      const settings = settingsRecord
        ? toUserSettings(settingsRecord)
        : { ...DEFAULT_SETTINGS };

      set({
        meanings: Object.fromEntries(meanings.map((m) => [m.id, m])),
        phrases: Object.fromEntries(phrases.map((p) => [p.id, p])),
        settings,
        isHydrated: true,
        isHydrating: false,
        hydrateError: null,
      });
    } catch (error) {
      set({
        isHydrating: false,
        hydrateError: getErrorMessage(error),
      });
    }
  },

  updateSettings: async (partial: Partial<UserSettings>) => {
    const { settings } = get();
    const next: UserSettings = { ...settings, ...partial };

    await saveSettings(next);
    set({ settings: next });
  },

  getMeaningById: (id: string) => get().meanings[id],
  getPhraseById: (id: string) => get().phrases[id],
}));

export { useStore };
export type { StoreState };
export { useUIStore } from './useUIStore';
