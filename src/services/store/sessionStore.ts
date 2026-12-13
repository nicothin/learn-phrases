import { create } from 'zustand';
import { SESSION_SIZE } from '../../constants';
import { buildSession, indexPhrases, reconcileSession, shuffleItems } from '../../domain/session';
import type { ExamplePhrase, Meaning, SelectedItem, Session } from '../../types';
import { useStore } from './index';

type Evaluation = 'correct' | 'incorrect';

interface SessionState {
  session: Session | null;
  evaluatedMap: Record<string, Evaluation>;

  generate: () => Promise<void>;
  refresh: () => Promise<void>;
  markEvaluated: (meaningId: string, result: Evaluation) => void;
  clear: () => void;
}

const isSameSelection = (left: SelectedItem[], right: SelectedItem[]): boolean => (
  left.length === right.length
  && left.every((item, index) => {
    const other = right[index];

    return other !== undefined
      && item.meaningId === other.meaningId
      && item.phraseId === other.phraseId;
  })
);

const reconcileFromStore = (
  meanings: Record<string, Meaning>,
  phrases: Record<string, ExamplePhrase>,
): void => {
  const { session } = useSessionStore.getState();

  if (!session) return;

  const next = reconcileSession({
    session,
    meaningsById: new Map(Object.entries(meanings)),
    phrasesById: new Map(Object.entries(phrases)),
    now: Date.now(),
    size: SESSION_SIZE,
  });

  if (!isSameSelection(session.items, next.items)) {
    useSessionStore.setState({ session: next });
  }
};

export const useSessionStore = create<SessionState>((set, get) => ({
  session: null,
  evaluatedMap: {},

  generate: async () => {
    const { meanings, phrases, isHydrated } = useStore.getState();

    if (!isHydrated || get().session) return;

    const now = Date.now();
    const session = buildSession({
      meanings: Object.values(meanings),
      phrasesById: indexPhrases(Object.values(phrases)),
      now,
      size: SESSION_SIZE,
    });

    set({ session, evaluatedMap: {} });
  },

  refresh: async () => {
    const { meanings, phrases, isHydrated } = useStore.getState();

    if (!isHydrated) return;

    const now = Date.now();
    const session = buildSession({
      meanings: Object.values(meanings),
      phrasesById: indexPhrases(Object.values(phrases)),
      now,
      size: SESSION_SIZE,
    });

    set({
      session: { ...session, items: shuffleItems(session.items) },
      evaluatedMap: {},
    });
  },

  markEvaluated: (meaningId, result) => {
    set((state) => ({
      evaluatedMap: { ...state.evaluatedMap, [meaningId]: result },
    }));
  },

  clear: () => {
    set({ session: null, evaluatedMap: {} });
  },
}));

// R9: session consistency is derived from data changes, not from mutation calls.
useStore.subscribe((state, previous) => {
  if (state.meanings === previous.meanings && state.phrases === previous.phrases) return;

  reconcileFromStore(state.meanings, state.phrases);
});
