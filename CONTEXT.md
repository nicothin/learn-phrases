# Learn Phrases

Application for learning English words using spaced repetition. Users add words with translations and systematically review them.

## Language

**Meaning**:
An individual sense/translation of a word. One word can have multiple meanings (e.g. "run" → "бежать" and "run" → "управлять").
_Avoid_: Definition, Sense

**Meaning identity**:
Two Meanings are the same when the normalized `lemma` (trimmed, collapsed whitespace, lowercased) and `pos` match. `translation` is not part of identity — it may contain multiple comma-separated variants and varies across imports.

**Example**:
A phrase illustrating the usage of a specific meaning in context.

**Phrase identity**:
Two ExamplePhrases are the same when their normalized `text` matches: trimmed, collapsed whitespace, lowercased, with a trailing `.` or `…` removed. `translation` is not part of identity.

**Lemma**:
Canonical base form of a word (nominative case for nouns, infinitive for verbs, etc.). Stored in the `lemma` field.

**Interval**:
Time period between reviews, in days. Levels 1–8 have the intervals 0, 2, 3, 5, 7, 10, 14, 20 (`REPEAT_INTERVALS_DAYS` in `src/constants.ts`). A correct answer raises the level and schedules the next review with the interval of the new level. A wrong answer lowers the level and makes the meaning due immediately.

**Level, knowledgeLvl**:
A number from 1 to 8 indicating how well the user knows a given word meaning. The higher the level, the less frequent the review. Level 8 means mastered: a meaning at level 8 never enters a session.

**Review**:
The moment a word meaning is shown to the user. A meaning is due when `showAfterTimestamp` is missing, `0`, or `<= now`. A meaning enters a session only when it is due, is below level 8, and has at least one existing example phrase.

**CEFR Level**:
Language proficiency level per the Common European Framework of Reference: A1, A2, B1, B2, C1, C2. Assigned to each Meaning.

**Session**:
A set of up to 42 selected items (meaning + chosen phrase) assembled by the selection algorithm for one learning cycle. A session stores ids only; content is read from the store and resolved at render. The session lives in memory, so a page refresh starts a new one.

**Gist backup**:
A full copy of all Meanings and Phrases stored as `learn-phrases.json` in a GitHub gist. Settings, the token and the gist id are never part of the backup. Loading a gist backup merges it into the local data through the same import path as a JSON file.

## Tag

Reusable tag/badge component (`src/shared/components/Tag/`). Renders an inline pill. Props:

- `onClick` — tag becomes a `<button>` (text renders as `<button className="tag__text">`)
- `onClose` — shows a close button (`<button className="tag__close">`, absolutely positioned, overlays right padding)
- `disabled` — disables all buttons, dims tag

Used to display metadata like CEFR level, POS labels, or filters. Import from `@shared/components`.

## Relationships

- A meaning has 0+ examples.
- An example can be used for multiple meanings.
- An example may potentially exist without belonging to any meaning.

## Persistence

IndexedDB (IDB) is the single source of truth. Versioned. On app startup, the DB version is checked and a migration runs if needed.

**Tables:**
- `meanings` (keyPath: `id`) — word meanings
- `phrases` (keyPath: `id`) — example phrases
- `settings` (keyPath: `id`) — user settings, single record with fixed key `user_settings`

**Zustand store** (`useStore`) — in-memory cache, hydrated from IDB on startup (`useHydrate`). Stores:
- `meanings`, `phrases` — `Record<string, T>`, O(1) access by id
- `settings` — `UserSettings` object (defaults applied on first launch)
- `isHydrated`, `isHydrating`, `hydrateError` — hydration state; a failed hydrate shows an error screen with a retry button
- `updateSettings(partial)` — writes to IDB and synchronously updates the store
- `getMeaningById(id)` / `getPhraseById(id)` — selectors for entity access

Mutations for meanings and phrases live in `src/services/store/commands.ts`: `createMeaning`, `updateMeaning`, `deleteMeaning`, `createPhrase`, `updatePhrase`, `deletePhrase`. Each one writes through the repository, then updates the store.

**UI store** (`useUIStore`) — modal and editing state: `editableMeaning`, `editablePhrase`, `importModalOpen`. Not persisted.

**Repository** (`src/services/repository`) — the `EntityRepository` port that the store uses for every read and write. Two adapters implement it: `indexedDb` for the app and `inMemory` for tests. The adapter is chosen in `src/services/repository/index.ts`, and nothing else imports a concrete adapter.

Settings are the exception: they are read and written by `src/services/db/settingsRepo.ts`, which the store calls directly. This bypasses the port and is listed as a known deviation in `docs/architecture.md`.
