# DB — IndexedDB persistence layer

Opens a single IndexedDB database (`lp4`, version 1) with three object stores: `meanings`, `phrases`, `settings`. Exposes the low-level primitives used by the repository adapter and settings.

Entity reads/writes go through `src/services/repository` (see `EntityRepository`). This folder only owns the connection, transactions, migrations, and settings.

## Usage

```ts
import { getDB, runTx, requestToPromise, closeDB } from './connection';
import { getSettings, saveSettings } from './settingsRepo';
```

### Transactions

```ts
const meaning = await runTx(['meanings', 'phrases'], 'readwrite', async (tx) => {
  const store = tx.objectStore('meanings');
  const current = await requestToPromise(store.get(id));
  const next = { ...current, translation: 'new' };

  await requestToPromise(store.put(next));

  return next;
});
```

`runTx` resolves on `transaction.oncomplete` and rejects on `onerror`/`onabort`. A promise that resolves on `request.onsuccess` is not considered a committed write.

### Connection

- `dbPromise` is reset when opening fails, so the next call retries.
- `onversionchange` closes the connection and resets the cache.
- `closeDB()` closes the cached connection (used by tests).

### Migrations

`DB_VERSION` and `MIGRATIONS` live in `connection.ts`. Migrations run in order inside `onupgradeneeded`; the base schema is created for a fresh database. The set is empty while the schema stays at version 1.

## API

| Function | Returns | Description |
|---|---|---|
| `openDB()` | `Promise<IDBDatabase>` | Create/open connection |
| `getDB()` | `Promise<IDBDatabase>` | Lazy singleton connection |
| `closeDB()` | `Promise<void>` | Close and forget the cached connection |
| `runTx(stores, mode, fn)` | `Promise<T>` | Transaction resolving on commit |
| `requestToPromise(request)` | `Promise<T>` | Request result as a promise |
| `getAll<T>(storeName)` | `Promise<T[]>` | Read all records |
| `get<T>(storeName, id)` | `Promise<T \| undefined>` | Read one record by id |
| `put<T>(storeName, value)` | `Promise<void>` | Insert or update after commit |
| `remove(storeName, id)` | `Promise<void>` | Delete after commit |
| `getSettings()` | `Promise<SettingsRecord \| undefined>` | User settings |
| `saveSettings(settings)` | `Promise<void>` | Persist settings |
