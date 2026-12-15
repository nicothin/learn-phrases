# Architecture

This file describes how the code is split into layers and which imports are allowed.
If this file and the code disagree, this file wins: fix the code, or change the rule on purpose and update this file in the same PR.

## One rule

Dependencies go one way: down the diagram. A lower layer never knows about a higher one.

```
pages, components, hooks     screens, forms, data wiring
            |
            v
services                     side effects: IndexedDB, files, network, toasts
            |
            v
domain                       rules: evaluation, sessions, import, identity
            |
            v
types.ts, constants.ts       domain vocabulary, shared by everyone

shared                       dumb components and pure helpers, app-agnostic
```

`shared` stands aside: any layer may use it, but it imports only `types`, `constants` and other files from `shared`.

## Layers

| Layer | What lives here | May import | Must not import |
|---|---|---|---|
| `src/pages` | routes and screens: Learn, Admin, Settings, About | anything below | - |
| `src/components` | feature components and modals | `hooks`, `services`, `domain`, `shared`, types | - |
| `src/hooks` | glue between UI and services, screen state | `services`, `domain`, `shared`, types | `pages` |
| `src/services/store` | zustand state, commands, `sessionStore` | `services/repository`, `domain`, `shared`, types | `services/db` directly, React components |
| `src/services/*` | `notification`, `fileService`, `gist`, `jsonValidation`, `backupImport` | `domain`, `services/store`, `shared`, types | `pages`, `components`, `hooks` |
| `src/services/repository` | the `EntityRepository` port and its `inMemory` and `indexedDb` adapters | `domain`, `services/db`, types | `services/store`, UI |
| `src/services/db` | IndexedDB connection and low-level records | `domain/errors`, types | everything else |
| `src/domain` | pure rules: `evaluate`, `buildSession`, `planImport`, `identity`, `normalize` | `domain`, `types`, `constants` | React, IndexedDB, `services`, `shared` |
| `src/shared` | reusable components, pure helpers, layout | `shared`, `types`, `constants` | `services`, `domain`, `pages`, `components`, `hooks` |
| `src/types.ts`, `src/constants.ts` | domain vocabulary and enums | nothing | everything else |

A short test: if a file needs React state, browser storage, network or a toast, it cannot live in `domain` or in `shared`.

## Where does a new file go?

1. A rule or a decision with no side effects: `src/domain`.
2. A pure function that knows nothing about the app: `src/shared/helpers`.
3. A React component that knows nothing about app data: `src/shared/components`.
4. A React component that knows about data, a modal or a feature: `src/components`.
5. Work with IndexedDB, files, network or notifications: `src/services`.
6. A screen or a route: `src/pages`.

## Review rules

- An import that points up is a bug. `shared` does not pull `services`, `domain` does not pull `services`, `services` does not pull UI.
- There are no cycles. If two modules need each other, one of them is on the wrong layer.
- `domain` does not import React, IndexedDB or `fetch`. Platform calls (`Date.now`, `crypto.randomUUID`, `Math.random`) are allowed only as default parameter values that a test can replace.
- `services/store` reads and writes data only through `EntityRepository`. The adapter is chosen in one place: `src/services/repository/index.ts`.
- There are no side effects at module level. Subscriptions and setup run from the app, not when a file is imported.
- Helpers live in `src/shared/helpers`. The old `src/helpers` directory is legacy: no new code goes there.

## Known deviations

The rules above describe the target state. Three places in the code do not follow them yet. They are listed here so they do not look accidental.

- `shared/components/NotificationItem` and `NotificationList` import `services/notification`. The list knows about the service, so its place is `src/components`; the item should receive data through props. While both live in `shared`, any consumer of the `@shared/components` barrel loads the notification store in dev and in tests.
- `services/store/index.ts` reads settings from `services/db/settingsRepo`, outside the port. Meanings and phrases go through `EntityRepository`, settings do not. The store therefore knows about the adapter, and a store test needs two mocks instead of one. Settings should become part of the port.
- `services/store/useSessionStore.ts` subscribes to `useStore` at module level. Importing the file turns the subscription on, there is no way to unsubscribe, and in dev HMR adds a second subscription. It needs an explicit setup call that returns `unsubscribe`, started from app bootstrap.

Imports are not checked automatically yet: the rules live on review only. The next step is `dependency-cruiser` in CI, with rules for upward imports, cycles and `services/db` imported by the store.

## Tests by layer

| Layer | How it is tested |
|---|---|
| `domain` | pure unit tests, including the edges: levels 1 to 8, repeat intervals, identity, import planning, session selection |
| `services/repository` | one shared contract suite in `src/services/repository/__tests__/repositoryContract.ts`, run against `inMemory` and `indexedDb` |
| `services/store` | the port and `settingsRepo` are mocked; hydration, failures and retries |
| `components`, `hooks` | `@testing-library/react`, behaviour from the user's point of view |
| whole app | manual for now: import, session, evaluation, reload, backup |

Coverage floors live in `vitest.config.ts` and run in CI as the `Test with coverage` step. They are floors, not targets: they catch a step backwards, they do not ask for tests for the sake of a percentage.

## Resources next to their module

A component, page, service or hook keeps what only it needs in its own directory:

```
src/shared/components/Tag/
  Tag.tsx        the component, named after the exported entity
  Tag.css        styles
  types.ts       TagProps and other named types
  constants.ts   values shared inside the module or configurable limits
  helpers/       one function per file, imported through index.ts
    index.ts
    someHelper.ts
```

No `types/` or `constants/` subdirectories: those are files. `helpers/` is the one folder, and it always has an `index.ts` barrel.

Rules and exceptions are in `AGENTS.md`, section "File and Resource Placement". The short version: file name matches the single export, `type` over `interface`, named props, `constants.ts` never imports `types.ts`, and global vocabulary stays in `src/types.ts` and `src/constants.ts`.

Migration status: components, pages, hooks, services and the domain keep their named types in a local `types.ts` next to the code. Constants and helpers are still being extracted module by module: a private value used by one file stays in that file, a value shared inside the module moves to a local `constants.ts`, and helper functions move to `helpers/`.

A type derived from a constant (`(typeof CONST)[keyof typeof CONST]`) lives in `types.ts` and imports the constant from `constants.ts`; the opposite direction is never allowed.

## Code conventions

- The `@shared` alias points to `src/shared`. New code uses aliases, not `../../../`.
- Shared types live in `src/types.ts`, constants and enums in `src/constants.ts`.
- User-facing error text comes from `getErrorMessage` in `@shared/helpers`.
- CSS follows BEM, uses variables instead of hardcoded values, and stays next to its component.
