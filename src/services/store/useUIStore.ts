import { create } from 'zustand';
import type { UIState } from './types';

export const useUIStore = create<UIState>((set) => ({
  editableMeaning: null,
  setEditableMeaning: (meaning) => set({ editableMeaning: meaning }),
  editablePhrase: null,
  setEditablePhrase: (phrase) => set({ editablePhrase: phrase }),
  importModalOpen: false,
  setImportModalOpen: (open) => set({ importModalOpen: open }),
}));
