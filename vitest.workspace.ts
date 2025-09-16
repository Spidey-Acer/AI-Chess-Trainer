import { defineWorkspace } from 'vitest/config'

export default defineWorkspace([
  // Package-specific configurations
  {
    test: {
      name: 'chess-engine',
      include: ['packages/chess-engine/**/*.{test,spec}.{js,ts}'],
      environment: 'node',
    },
  },
  {
    test: {
      name: 'database',
      include: ['packages/database/**/*.{test,spec}.{js,ts}'],
      environment: 'node',
    },
  },
  {
    test: {
      name: 'auth',
      include: ['packages/auth/**/*.{test,spec}.{js,ts}'],
      environment: 'node',
    },
  },
  {
    test: {
      name: 'ai-coach',
      include: ['packages/ai-coach/**/*.{test,spec}.{js,ts}'],
      environment: 'node',
    },
  },
  {
    test: {
      name: 'adaptive-learning',
      include: ['packages/adaptive-learning/**/*.{test,spec}.{js,ts}'],
      environment: 'node',
    },
  },
  {
    test: {
      name: 'payments',
      include: ['packages/payments/**/*.{test,spec}.{js,ts}'],
      environment: 'node',
    },
  },
  {
    test: {
      name: 'ui',
      include: ['packages/ui/**/*.{test,spec}.{js,tsx}'],
      environment: 'jsdom',
      setupFiles: ['packages/ui/src/test-setup.ts'],
    },
  },
  {
    test: {
      name: 'web-app',
      include: ['apps/web/**/*.{test,spec}.{js,ts,tsx}'],
      environment: 'jsdom',
      setupFiles: ['apps/web/src/test-setup.ts'],
    },
  },
])