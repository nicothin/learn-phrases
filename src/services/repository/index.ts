import { createIndexedDbRepository } from './createIndexedDbRepository';

export const repository = createIndexedDbRepository();

export { createInMemoryRepository } from './createInMemoryRepository';
export type { EntityRepository, MeaningDraft, PhraseDraft } from './types';
