import { createInMemoryRepository } from '../inMemory';
import { defineRepositoryContract } from './repositoryContract';

defineRepositoryContract({
  name: 'in-memory repository',
  createRepository: () => createInMemoryRepository(),
});
