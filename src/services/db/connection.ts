const DB_NAME = 'lp4';
const DB_VERSION = 1;

const STORE_NAMES = ['meanings', 'phrases', 'settings'] as const;

type Migration = (db: IDBDatabase, tx: IDBTransaction) => void;

// Schema is still version 1 (Q4: no bulk legacy repair). New migrations are
// added here when the schema changes.
const MIGRATIONS: Record<number, Migration> = {};

const createBaseSchema = (db: IDBDatabase): void => {
  for (const name of STORE_NAMES) {
    if (!db.objectStoreNames.contains(name)) {
      db.createObjectStore(name, { keyPath: 'id' });
    }
  }
};

let dbPromise: Promise<IDBDatabase> | null = null;

const openDB = (): Promise<IDBDatabase> => (
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    request.onblocked = () => reject(new Error('IndexedDB upgrade blocked by another tab'));
    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };

      resolve(db);
    };
    request.onupgradeneeded = (event) => {
      const db = request.result;
      const tx = request.transaction;

      if (!tx) return;

      if (event.oldVersion === 0) {
        createBaseSchema(db);
      }

      for (let version = event.oldVersion + 1; version <= DB_VERSION; version++) {
        MIGRATIONS[version]?.(db, tx);
      }
    };
  })
);

const getDB = (): Promise<IDBDatabase> => {
  if (!dbPromise) {
    dbPromise = openDB().catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }

  return dbPromise;
};

const closeDB = async (): Promise<void> => {
  const promise = dbPromise;

  dbPromise = null;

  if (!promise) return;

  try {
    const db = await promise;

    db.close();
  } catch {
    // The connection failed to open; nothing to close.
  }
};

const requestToPromise = <T>(request: IDBRequest<T>): Promise<T> => (
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  })
);

const runTx = async <T>(
  storeNames: string | string[],
  mode: IDBTransactionMode,
  fn: (tx: IDBTransaction) => Promise<T>,
): Promise<T> => {
  const db = await getDB();

  return new Promise<T>((resolve, reject) => {
    let tx: IDBTransaction;

    try {
      tx = db.transaction(storeNames, mode);
    } catch (error) {
      reject(error);
      return;
    }

    let result: T | undefined;
    let isSettled = false;

    tx.oncomplete = () => {
      if (isSettled) return;

      isSettled = true;
      resolve(result as T);
    };
    tx.onerror = () => {
      if (isSettled) return;

      isSettled = true;
      reject(tx.error ?? new Error('IndexedDB transaction failed'));
    };
    tx.onabort = () => {
      if (isSettled) return;

      isSettled = true;
      reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    };

    let execution: Promise<T>;

    try {
      execution = fn(tx);
    } catch (error) {
      isSettled = true;
      try {
        tx.abort();
      } catch {
        // The transaction may already be finished.
      }
      reject(error);
      return;
    }

    execution.then(
      (value) => {
        result = value;
      },
      (error) => {
        if (isSettled) return;

        isSettled = true;
        try {
          tx.abort();
        } catch {
          // The transaction may already be finished.
        }
        reject(error);
      },
    );
  });
};

const getAll = async <T>(storeName: string): Promise<T[]> => (
  runTx(storeName, 'readonly', (tx) => requestToPromise<T[]>(tx.objectStore(storeName).getAll()))
);

const get = async <T>(storeName: string, id: string): Promise<T | undefined> => (
  runTx(storeName, 'readonly', (tx) => requestToPromise<T | undefined>(tx.objectStore(storeName).get(id)))
);

const put = async <T>(storeName: string, value: T): Promise<void> => (
  runTx(storeName, 'readwrite', async (tx) => {
    await requestToPromise(tx.objectStore(storeName).put(value));
  })
);

const remove = async (storeName: string, id: string): Promise<void> => (
  runTx(storeName, 'readwrite', async (tx) => {
    await requestToPromise(tx.objectStore(storeName).delete(id));
  })
);

export { openDB, getDB, closeDB, runTx, requestToPromise, getAll, get, put, remove };
