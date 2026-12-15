import { createInMemoryRepository } from '../createInMemoryRepository';
import { defineRepositoryContract } from './repositoryContract';

defineRepositoryContract({
  name: 'in-memory repository',
  createRepository: () => createInMemoryRepository(),
});
