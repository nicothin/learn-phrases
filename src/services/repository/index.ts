import { createIndexedDbRepository } from './indexedDb';

export const repository = createIndexedDbRepository();

export { createInMemoryRepository } from './inMemory';
export type { EntityRepository, MeaningDraft, PhraseDraft } from './types';
