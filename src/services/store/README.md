# Store

Three zustand stores providing global state: entity cache, learning session, and UI.

---

## `useStore` — entity cache

In-memory cache of all meanings, phrases, and settings, hydrated from IndexedDB on app startup.

### Reading

```tsx
import { useStore } from '../../services/store';

const meanings = useStore(s => s.meanings);
const meaning = useStore(s => s.getMeaningById(id));
const isHydrated = useStore(s => s.isHydrated);
```

### Commands

Writes go through `src/services/store/commands.ts`. Every command patches an entity by id, updates the store after commit, and relies on the session subscription for reconciliation.

```ts
import {
  applyImport,
  createMeaning,
  createPhrase,
  deleteMeaning,
  deletePhrase,
  evaluate,
  updateMeaning,
  updatePhrase,
} from '../../services/store/commands';

const phrase = await createPhrase({
  text: 'I love this',
  translation: 'Я люблю это',
});

const meaning = await createMeaning({
  lemma: 'love',
  pos: 'verb',
  translation: 'любить',
  cefrLevel: 'A1',
  exampleIds: [phrase.id],
  knowledgeLvl: 1,
  showAfterTimestamp: Date.now(),
});

await updateMeaning(meaning.id, { translation: 'любить (сильно)' });
await updatePhrase(phrase.id, { translation: 'Я очень люблю это' });
await evaluate({ meaningId: meaning.id, phraseId: phrase.id, result: 'correct', now: Date.now() });
await deletePhrase(phrase.id);
await deleteMeaning(meaning.id);
```

`deletePhrase` removes the phrase id from every meaning. `evaluate` writes the meaning scheduling fields and the phrase `lastShownTimestamp` in one transaction.

Imports are planned purely (`planImport` / `planBackupImport`) and then committed with `applyImport(plan)`. It applies the whole plan in one transaction and refreshes the entity cache from the repository on success:

```ts
import { planImport } from '../../domain/import';

const plan = planImport({ entries, currentMeanings, currentPhrases });

const result = await applyImport(plan);
// result: { created, merged, phrasesCreated, phrasesReused, translationConflicts, errors }
```

### Hydration

Called at the app root via `useHydrate()`. While loading — `isHydrated === false`.

```tsx
import { useHydrate } from '../../hooks/useHydrate';

function App() {
  const isHydrated = useHydrate();
  if (!isHydrated) return <Spinner />;
  // ...
}
```

---

## `useSessionStore` — learning session

The session stores only `{ meaningId, phraseId }` selections (`Session`). Content is resolved from `useStore` in `useLearningSession`.

```ts
import { useSessionStore } from '../../services/store/useSessionStore';
```

| Method | Description |
|---|---|
| `generate()` | Build a deterministic session from current store state (no-op if a session exists) |
| `refresh()` | Rebuild and shuffle the session with Fisher–Yates |
| `markEvaluated(meaningId, result)` | Mark a meaning as `'correct'` / `'incorrect'` |
| `clear()` | Reset the session |

```tsx
const session = useSessionStore(s => s.session);
const evaluatedMap = useSessionStore(s => s.evaluatedMap);
```

The session reconciles automatically when `meanings` or `phrases` change: existing order is kept, broken phrases get a fallback, deleted meanings are removed, and eligible new meanings are appended while there is room.

---

## `useUIStore` — UI state

```ts
import { useUIStore } from '../../services/store';
```

```tsx
const editableMeaning = useUIStore(s => s.editableMeaning);
const setEditableMeaning = useUIStore(s => s.setEditableMeaning);
const importModalOpen = useUIStore(s => s.importModalOpen);
const setImportModalOpen = useUIStore(s => s.setImportModalOpen);
```
