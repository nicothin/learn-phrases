# ADR-0002: Core data contract for session, writes, and import

**Status:** Accepted

The learning session used to snapshot whole `Meaning`/`ExamplePhrase` objects and patch them by hand, writes replaced entire entities, and imports ran as sequential writes over a stale snapshot. That produced a stale queue, lost fields, duplicate/orphan phrases, and non-atomic imports. Decision: separate the session *selection* (`{ meaningId, phraseId }`) from *content* resolved live from the store; make every write a patch applied inside one IndexedDB transaction; plan imports purely and apply them atomically and idempotently. The full obligations, invariants, and acceptance tests are in `docs/core-contract.md`.

Alternatives considered: a full rewrite (rejected — the defects cluster in three seams, while 322 tests and the settled domain model would be lost); keeping snapshots and patching manually (rejected — reproduces the same class of bugs).

Consequences: editing a card never reorders the queue; deleting the chosen phrase swaps it in place or removes the item; deleting a meaning leaves shared phrases intact; legacy duplicates and dangling ids are tolerated on read rather than bulk-repaired.
