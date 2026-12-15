import { closeDB } from '../../db/connection';
import { createIndexedDbRepository } from '../createIndexedDbRepository';
import { defineRepositoryContract } from './repositoryContract';

const DB_NAME = 'lp4';

const deleteDatabase = () => new Promise<void>((resolve, reject) => {
  const request = indexedDB.deleteDatabase(DB_NAME);

  request.onsuccess = () => resolve();
  request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error('Database deletion is blocked'));
});

const resetDatabase = async (): Promise<void> => {
  await closeDB();
  await deleteDatabase();
};

defineRepositoryContract({
  name: 'IndexedDB repository',
  createRepository: () => createIndexedDbRepository(),
  reset: resetDatabase,
});
