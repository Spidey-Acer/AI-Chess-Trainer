import '@testing-library/jest-dom';
import { beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { resetDatabase } from '../utils/database-utils';
import { setupTestEnvironment, teardownTestEnvironment } from '../utils/test-environment';
import { ChessTestFixtures } from '../fixtures/chess-fixtures';

// Extend Vitest matchers with chess-specific assertions
import '../matchers/chess-matchers';

// Global test setup
beforeAll(async () => {
  // Set up test environment
  await setupTestEnvironment();

  // Initialize chess fixtures
  await ChessTestFixtures.initialize();

  // Configure test timeouts for chess analysis
  vi.setConfig({ testTimeout: 30000 });

  // Mock external services
  setupMocks();
});

afterAll(async () => {
  // Clean up test environment
  await teardownTestEnvironment();

  // Clean up chess fixtures
  await ChessTestFixtures.cleanup();
});

beforeEach(async () => {
  // Reset database to clean state
  await resetDatabase();

  // Clear all mocks
  vi.clearAllMocks();

  // Reset chess engine state
  if (global.chessEngine) {
    global.chessEngine.reset();
  }
});

afterEach(() => {
  // Clean up React components
  cleanup();

  // Clear any remaining timers
  vi.clearAllTimers();

  // Reset DOM state
  document.body.innerHTML = '';
});

// Mock external services and APIs
function setupMocks() {
  // Mock Stockfish engine for consistent testing
  vi.mock('stockfish', () => ({
    default: vi.fn(() => ({
      postMessage: vi.fn(),
      onmessage: vi.fn(),
      terminate: vi.fn(),
    })),
  }));

  // Mock Claude API
  vi.mock('@anthropic-ai/sdk', () => ({
    default: vi.fn(() => ({
      messages: {
        create: vi.fn(),
      },
    })),
  }));

  // Mock Stripe
  vi.mock('stripe', () => ({
    default: vi.fn(() => ({
      paymentIntents: {
        create: vi.fn(),
        confirm: vi.fn(),
      },
      webhooks: {
        constructEvent: vi.fn(),
      },
    })),
  }));

  // Mock email service
  vi.mock('resend', () => ({
    Resend: vi.fn(() => ({
      emails: {
        send: vi.fn(),
      },
    })),
  }));

  // Mock WebSocket for real-time features
  global.WebSocket = vi.fn(() => ({
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    send: vi.fn(),
    close: vi.fn(),
    readyState: 1,
  })) as any;

  // Mock geolocation for mobile testing
  global.navigator.geolocation = {
    getCurrentPosition: vi.fn(),
    watchPosition: vi.fn(),
    clearWatch: vi.fn(),
  };

  // Mock speech API for voice features
  global.speechSynthesis = {
    speak: vi.fn(),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn(() => []),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    pending: false,
    speaking: false,
    paused: false,
  } as any;

  // Mock Web Audio API for sound effects
  global.AudioContext = vi.fn(() => ({
    createOscillator: vi.fn(),
    createGain: vi.fn(),
    destination: {},
    currentTime: 0,
  })) as any;

  // Mock localStorage
  const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
    length: 0,
    key: vi.fn(),
  };
  global.localStorage = localStorageMock;

  // Mock sessionStorage
  global.sessionStorage = localStorageMock;

  // Mock IndexedDB for offline storage testing
  global.indexedDB = {
    open: vi.fn(),
    deleteDatabase: vi.fn(),
    cmp: vi.fn(),
  } as any;

  // Mock crypto API for secure features
  global.crypto = {
    getRandomValues: vi.fn((arr) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    }),
    randomUUID: vi.fn(() => 'test-uuid-1234'),
    subtle: {
      encrypt: vi.fn(),
      decrypt: vi.fn(),
      generateKey: vi.fn(),
      importKey: vi.fn(),
      exportKey: vi.fn(),
    },
  } as any;

  // Mock ResizeObserver for responsive components
  global.ResizeObserver = vi.fn(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }));

  // Mock IntersectionObserver for lazy loading
  global.IntersectionObserver = vi.fn(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }));

  // Mock matchMedia for responsive design testing
  global.matchMedia = vi.fn((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  // Mock performance API for benchmarking
  global.performance = {
    ...global.performance,
    mark: vi.fn(),
    measure: vi.fn(),
    getEntriesByName: vi.fn(() => []),
    getEntriesByType: vi.fn(() => []),
    clearMarks: vi.fn(),
    clearMeasures: vi.fn(),
    now: vi.fn(() => Date.now()),
  };

  // Console mocks for test output control
  const originalConsole = global.console;
  global.console = {
    ...originalConsole,
    log: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    info: vi.fn(),
  };
}

// Global test utilities
declare global {
  var chessEngine: any;
  var testUtils: {
    waitForChessAnalysis: (timeout?: number) => Promise<void>;
    createTestGame: (fen?: string) => any;
    simulateUserMove: (from: string, to: string) => Promise<void>;
  };
}

global.testUtils = {
  waitForChessAnalysis: async (timeout = 5000) => {
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const check = () => {
        if (global.chessEngine?.isAnalyzing === false) {
          resolve();
        } else if (Date.now() - start > timeout) {
          reject(new Error('Chess analysis timeout'));
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });
  },

  createTestGame: (fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') => {
    return {
      id: 'test-game-' + Math.random().toString(36).substr(2, 9),
      fen,
      moves: [],
      players: {
        white: { id: 'test-white', name: 'Test White' },
        black: { id: 'test-black', name: 'Test Black' },
      },
      status: 'active',
      createdAt: new Date().toISOString(),
    };
  },

  simulateUserMove: async (from: string, to: string) => {
    // Simulate chess move with proper validation
    const move = { from, to };

    // Validate move format
    if (!/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) {
      throw new Error('Invalid move format');
    }

    // Simulate engine processing
    await new Promise(resolve => setTimeout(resolve, 10));

    return move;
  },
};

// Error handling for unhandled promise rejections in tests
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Increase timeout for chess analysis tests
vi.setConfig({
  testTimeout: 30000,
  hookTimeout: 10000,
});