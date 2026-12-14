import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['@testing-library/jest-dom/vitest', 'fake-indexeddb/auto'],
      coverage: {
        provider: 'v8',
        reporter: ['text'],
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          'src/**/*.test.*',
          'src/**/*.spec.*',
          'src/**/__tests__/**',
          'src/main.tsx',
          'src/App.tsx',
          'src/**/index.ts',
          'src/shared/components/Icon/icons/**',
          'src/shared/layouts/**',
          'src/pages/About/About.tsx',
          'src/pages/PageNotFound/PageNotFound.tsx',
        ],
        thresholds: {
          // Floors, not targets: they only have to catch a backwards step.
          statements: 60,
          branches: 56,
          functions: 56,
          lines: 61,
          'src/domain/**': {
            statements: 80,
            branches: 72,
            functions: 80,
            lines: 80,
          },
          'src/services/repository/**': {
            statements: 93,
            branches: 76,
            functions: 95,
            lines: 93,
          },
        },
      },
    },
  }),
);
