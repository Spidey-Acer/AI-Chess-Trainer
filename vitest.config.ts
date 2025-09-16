import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/',
        'dist/',
        '.next/',
        'coverage/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/*.test.*',
        '**/*.spec.*',
        '**/test-setup.*',
        '**/test-utils.*',
        '**/env.*',
        '**/fixtures/**',
        '**/mocks/**',
        'apps/web/middleware.ts',
        'packages/*/index.ts',
      ],
      thresholds: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        // Package-specific thresholds
        'packages/chess-engine/': {
          branches: 90,
          functions: 90,
          lines: 90,
          statements: 90,
        },
        'packages/database/': {
          branches: 75,
          functions: 75,
          lines: 75,
          statements: 75,
        },
      },
    },
    testTimeout: 10000,
    setupFiles: ['./tests/utils/chess-matchers.ts'],
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './'),
      '@chessmind/chess-engine': resolve(__dirname, 'packages/chess-engine'),
      '@chessmind/database': resolve(__dirname, 'packages/database'),
      '@chessmind/auth': resolve(__dirname, 'packages/auth'),
      '@chessmind/ai-coach': resolve(__dirname, 'packages/ai-coach'),
      '@chessmind/ui': resolve(__dirname, 'packages/ui'),
      '@chessmind/payments': resolve(__dirname, 'packages/payments'),
      '@chessmind/adaptive-learning': resolve(__dirname, 'packages/adaptive-learning'),
    },
  },
})