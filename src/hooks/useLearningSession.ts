import { useEffect, useMemo } from 'react';
import { indexPhrases, resolveItems } from '../domain/session';
import { useStore } from '../services/store';
import { useSessionStore } from '../services/store/useSessionStore';
import type { LearningItem } from '../types';

interface UseLearningSessionResult {
  sessionId: string | null;
  items: LearningItem[];
  isLoading: boolean;
  refresh: () => Promise<void>;
}

export function useLearningSession(): UseLearningSessionResult {
  const isHydrated = useStore((state) => state.isHydrated);
  const meanings = useStore((state) => state.meanings);
  const phrases = useStore((state) => state.phrases);
  const session = useSessionStore((state) => state.session);
  const generate = useSessionStore((state) => state.generate);
  const refresh = useSessionStore((state) => state.refresh);

  const items = useMemo(() => {
    if (!session) return [];

    return resolveItems(
      session,
      new Map(Object.entries(meanings)),
      indexPhrases(Object.values(phrases)),
    );
  }, [session, meanings, phrases]);

  useEffect(() => {
    if (isHydrated && !session) {
      generate();
    }
  }, [isHydrated, session, generate]);

  return { sessionId: session?.id ?? null, items, isLoading: !isHydrated, refresh };
}
