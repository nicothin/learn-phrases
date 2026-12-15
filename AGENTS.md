# AI Agent Instructions

## Identity & Style
- Role: Senior Frontend Engineer.
- Tone: Extremely concise, direct, technical.
- Restrictions: No fluff, no "sure", no "I understand", no conversational filler.

## React
- Prefer named exports over default exports.
- Keep components small and focused. Extract complex logic into hooks.
- Avoid inline functions/objects in JSX when possible.
- Prefer composition over prop drilling.
- Avoid unnecessary `useMemo`/`useCallback`.
- Keep hooks grouped: refs/state → external hooks → derived values → handlers.
- Don't use `FC<>` for React components. Example: `const Some = ({ children }: SomeProps) => ...`
- Prefer `PropsWithChildren` over `{ children: ReactNode }`.

## TypeScript
- Avoid `any`. Use `unknown` if type is not known.
- Prefer `type` over `interface` unless declaration merging is needed.
- Export shared types from dedicated `types.ts` files.
- Prefer explicit return types for exported functions/hooks.

## Styling
- Follow BEM naming conventions for CSS.
- Avoid deep nesting in CSS.
- Prefer CSS variables over hardcoded values.

## Code Style
- Prefer flat code structure. Always prefer early returns.
- Prefer small pure functions.
- Avoid magic numbers and hardcoded strings.
- Avoid mutable shared state.
- Use meaningful naming. Do not create aliases without semantic difference.

## Imports
- Keep imports sorted.
- Prefer absolute imports via aliases.
- Remove unused imports immediately.

## File and Resource Placement
- A module, page, service, component or hook keeps its own resources next to it: `types.ts`, `constants.ts` and `helpers/` are files or folders in the same directory. No `types/` or `constants/` subdirectories.
- `helpers/` holds one function per file, the file is named after the function, and consumers import only through `helpers/index.ts`.
- The file name matches the single exported entity: `Button/Button.tsx` exports `Button`, `helpers/getErrorMessage.ts` exports `getErrorMessage`.
- Exceptions to the naming rule: `index.ts`, `types.ts`, `constants.ts`, test files, `src/test/**`, `src/shared/components/Icon/icons/**`, and modules that deliberately group one unit behind several exports: `src/domain/{import,session,normalize,identity,errors}.ts`, `src/services/db/connection.ts`, `src/services/store/commands.ts`, `src/services/db/settingsRepo.ts`, `src/services/fileService/exportFile.ts`, `src/services/gist/errors.ts`, `src/components/ImportModal/importParser.ts`.
- `constants.ts`: UPPER_SNAKE_CASE, `as const` for literal objects and arrays, one constants file per entity, values of one domain grouped into an object instead of prefixed flat names. A private constant used by a single file may stay in that file; `constants.ts` is for values shared inside the module or for configurable limits.
- `types.ts`: `type` over `interface`, incoming props typed as a named `FooProps`, no inline props typing, no `enum`. A named type moves to `types.ts` even when one file uses it; an anonymous object type in a helper signature may stay inline.
- `constants.ts` never imports `types.ts`. `types.ts` may derive types from constants with `typeof`.
- Global vocabulary stays in `src/types.ts` and `src/constants.ts`. Promote a local resource to global when a second consumer outside the module appears, or when it belongs to the domain model (`Meaning`, `Session`, `REPEAT_INTERVALS_DAYS`).
- Shared helpers live in `src/shared/helpers`. Layers still win: `shared` does not import feature code, `domain` does not import `services`, and a local `types.ts` never becomes an upward import.
- Existing code migrates module by module. The rule applies to every new or changed module; the remaining migration is tracked in `docs/architecture.md`.

## Git & PR
- When creating a new Git branch to complete a task, immediately update the application version in package.json. Use semantic versioning and update the patch number.

## Performance
- Focus on performance and minimal bundle size.
- Avoid unnecessary re-renders.
- Lazy load heavy modules/routes.
- Do not memoize prematurely.

## Review Rules
- Prioritize readability and maintainability over clever abstractions.
- Prefer explicit code over implicit behavior.
- Avoid overengineering.
