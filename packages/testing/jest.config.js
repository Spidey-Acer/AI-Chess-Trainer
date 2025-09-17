/** @type {import('jest').Config} */
module.exports = {
  displayName: 'ChessMind AI Testing Framework',

  // Test environment
  testEnvironment: 'node',

  // Test file patterns
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.{js,jsx,ts,tsx}',
    '<rootDir>/src/**/*.(test|spec).{js,jsx,ts,tsx}'
  ],

  // Transform files
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      useESM: true,
      tsconfig: {
        compilerOptions: {
          module: 'ESNext',
          moduleResolution: 'node',
          allowSyntheticDefaultImports: true,
          esModuleInterop: true
        }
      }
    }],
    '^.+\\.(js|jsx)$': 'babel-jest'
  },

  // Module resolution
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@chessmind/(.*)$': '<rootDir>/../$1/src',
    '^@testing/(.*)$': '<rootDir>/src/$1'
  },

  // Setup files
  setupFilesAfterEnv: [
    '<rootDir>/src/setup/jest.setup.ts'
  ],

  // Coverage configuration
  collectCoverage: true,
  coverageDirectory: '<rootDir>/coverage',
  collectCoverageFrom: [
    'src/**/*.{ts,tsx,js,jsx}',
    '!src/**/*.d.ts',
    '!src/**/*.config.{ts,js}',
    '!src/**/index.{ts,js}',
    '!src/types/**',
    '!src/mocks/**',
    '!src/fixtures/**',
    '!src/setup/**'
  ],

  // Coverage thresholds (Enterprise standards)
  coverageThreshold: {
    global: {
      branches: 85,
      functions: 90,
      lines: 90,
      statements: 90
    },
    // Chess-specific modules require higher coverage
    'src/chess/**/*.ts': {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    },
    // AI modules
    'src/ai/**/*.ts': {
      branches: 90,
      functions: 90,
      lines: 92,
      statements: 92
    }
  },

  // Coverage reporters
  coverageReporters: [
    'text',
    'text-summary',
    'html',
    'lcov',
    'json',
    'cobertura'
  ],

  // Test timeouts
  testTimeout: 30000,

  // Jest extensions and reporters
  reporters: [
    'default',
    ['jest-html-reporters', {
      publicName: 'ChessMind AI Test Report',
      filename: 'test-report.html',
      openReport: false,
      includeFailureMsg: true,
      includeSuiteFailure: true
    }],
    ['jest-junit', {
      outputDirectory: 'test-results',
      outputName: 'junit.xml',
      suiteName: 'ChessMind AI Tests',
      classNameTemplate: '{classname}',
      titleTemplate: '{title}',
      includeShortConsoleOutput: true
    }],
    ['jest-sonar', {
      outputDirectory: 'test-results',
      outputName: 'sonar-report.xml',
      reportedFilePath: 'relative'
    }]
  ],

  // Global variables for chess testing
  globals: {
    'ts-jest': {
      useESM: true
    },
    // Chess engine configuration for tests
    CHESS_ENGINE_PATH: process.env.CHESS_ENGINE_PATH || '/usr/local/bin/stockfish',
    CHESS_ENGINE_DEPTH: parseInt(process.env.CHESS_ENGINE_DEPTH) || 10,
    CHESS_ENGINE_TIME: parseInt(process.env.CHESS_ENGINE_TIME) || 1000,

    // Test database configuration
    TEST_DB_URL: process.env.TEST_DB_URL || 'postgresql://test:test@localhost:5432/chessmind_test',
    TEST_REDIS_URL: process.env.TEST_REDIS_URL || 'redis://localhost:6379/1',

    // API testing configuration
    TEST_API_BASE_URL: process.env.TEST_API_BASE_URL || 'http://localhost:3000',
    TEST_AUTH_TOKEN: process.env.TEST_AUTH_TOKEN || 'test-token-123',

    // Chess-specific test configuration
    ENABLE_CHESS_ENGINE_TESTS: process.env.ENABLE_CHESS_ENGINE_TESTS !== 'false',
    ENABLE_AI_COACH_TESTS: process.env.ENABLE_AI_COACH_TESTS !== 'false',
    ENABLE_PUZZLE_TESTS: process.env.ENABLE_PUZZLE_TESTS !== 'false'
  },

  // Test environment setup
  globalSetup: '<rootDir>/src/setup/global-setup.ts',
  globalTeardown: '<rootDir>/src/setup/global-teardown.ts',

  // Module directories
  moduleDirectories: [
    'node_modules',
    '<rootDir>/src',
    '<rootDir>/../shared/src'
  ],

  // File extensions
  moduleFileExtensions: [
    'ts',
    'tsx',
    'js',
    'jsx',
    'json'
  ],

  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/build/',
    '/dist/',
    '/coverage/'
  ],

  // Transform ignore patterns
  transformIgnorePatterns: [
    'node_modules/(?!(chess.js|@chessmind/.*)/)'
  ],

  // Clear mocks between tests
  clearMocks: true,
  restoreMocks: true,
  resetMocks: true,

  // Verbose output for debugging
  verbose: process.env.NODE_ENV === 'development',

  // Detect open handles (useful for debugging async issues)
  detectOpenHandles: true,
  forceExit: true,

  // Test result processor for custom formatting
  testResultsProcessor: '<rootDir>/src/processors/test-results-processor.ts',

  // Watch plugins for development
  watchPlugins: [
    'jest-watch-typeahead/filename',
    'jest-watch-typeahead/testname',
    'jest-watch-select-projects'
  ],

  // Projects for multi-package testing
  projects: [
    {
      displayName: 'unit',
      testMatch: ['<rootDir>/src/chess/**/*.test.ts', '<rootDir>/src/ai/**/*.test.ts'],
      testEnvironment: 'node'
    },
    {
      displayName: 'integration',
      testMatch: ['<rootDir>/src/integration/**/*.test.ts'],
      testEnvironment: 'node',
      globalSetup: '<rootDir>/src/setup/integration-setup.ts'
    },
    {
      displayName: 'e2e',
      testMatch: ['<rootDir>/src/e2e/**/*.test.ts'],
      testEnvironment: 'node',
      setupFilesAfterEnv: ['<rootDir>/src/setup/e2e-setup.ts']
    }
  ],

  // Error handling
  errorOnDeprecated: true,
  bail: process.env.CI ? 1 : false,

  // Snapshot configuration
  updateSnapshot: process.env.UPDATE_SNAPSHOTS === 'true',

  // Custom matchers and utilities
  snapshotSerializers: [
    '<rootDir>/src/serializers/chess-position-serializer.ts',
    '<rootDir>/src/serializers/game-state-serializer.ts'
  ]
};