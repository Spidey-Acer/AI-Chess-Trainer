import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setup/vitest.setup.ts'],
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/*.spec.{ts,tsx}',
        'src/setup/**',
        'src/fixtures/**',
        'src/mocks/**',
        'src/types/**',
        'src/**/*.d.ts',
      ],
      thresholds: {
        global: {
          branches: 85,
          functions: 85,
          lines: 85,
          statements: 85,
        },
        // Chess-specific modules require higher coverage
        'src/chess/**': {
          branches: 95,
          functions: 95,
          lines: 95,
          statements: 95,
        },
        'src/engine/**': {
          branches: 90,
          functions: 90,
          lines: 90,
          statements: 90,
        },
      },
    },
    reporters: ['verbose', 'junit', 'json'],
    outputFile: {
      junit: './test-results/junit.xml',
      json: './test-results/results.json',
    },
    testTimeout: 10000,
    hookTimeout: 10000,
    teardownTimeout: 10000,
    isolate: true,
    pool: 'threads',
    poolOptions: {
      threads: {
        minThreads: 1,
        maxThreads: 4,
      },
    },
    watch: false,
    // Chess-specific test configuration
    include: [
      'src/**/*.{test,spec}.{ts,tsx}',
      'src/chess/**/*.test.{ts,tsx}',
      'src/engine/**/*.test.{ts,tsx}',
    ],
    exclude: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
      'src/e2e/**',
      'src/load/**',
      'src/contract/**',
    ],
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@fixtures': resolve(__dirname, './src/fixtures'),
      '@mocks': resolve(__dirname, './src/mocks'),
      '@utils': resolve(__dirname, './src/utils'),
    },
  },
  define: {
    __TEST__: true,
  },
});