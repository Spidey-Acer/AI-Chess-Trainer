export interface TestResults {
  timestamp: Date;
  environment: string;
  testSuites: TestSuite[];
  summary: TestSummary;
  coverage: CoverageMetrics;
  performance: PerformanceMetrics;
  chessMetrics: ChessSpecificMetrics;
}

export interface TestSuite {
  name: string;
  type: 'unit' | 'integration' | 'contract' | 'e2e' | 'performance';
  startTime: Date;
  endTime: Date;
  tests: TestCase[];
  coverage: CoverageMetrics;
  passed: number;
  failed: number;
  skipped: number;
}

export interface TestCase {
  name: string;
  status: 'passed' | 'failed' | 'skipped';
  duration: number;
  error?: string;
  metadata?: Record<string, any>;
}

export interface TestSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
}

export interface CoverageMetrics {
  lines: number;
  functions: number;
  branches: number;
  statements: number;
}

export interface PerformanceMetrics {
  avgResponseTime: number;
  maxResponseTime: number;
  requestsPerSecond: number;
  errorRate: number;
}

export interface ChessSpecificMetrics {
  positionValidationAccuracy: number;
  moveGenerationCorrectness: number;
  aiExplanationQuality: number;
  puzzleRatingAccuracy: number;
}

export interface QAConfig {
  environment: string;
  testTimeout: number;
  retries: number;
  parallel: boolean;
  coverage: {
    threshold: {
      lines: number;
      functions: number;
      branches: number;
      statements: number;
    };
    exclude: string[];
  };
  notifications: {
    enabled: boolean;
    slack?: {
      enabled: boolean;
      webhookUrl?: string;
      channels: string[];
    };
    email?: {
      enabled: boolean;
      recipients: string[];
      smtp: {
        host: string;
        port: number;
        secure: boolean;
        auth: {
          user: string;
          pass: string;
        };
      };
    };
  };
  reporting: {
    formats: ('html' | 'json' | 'junit' | 'markdown')[];
    outputDir: string;
    includeChessMetrics: boolean;
    historicalTrends: boolean;
  };
}

export interface ChessTestContext {
  position: string; // FEN notation
  expectedMoves: string[];
  evaluation?: {
    score: number;
    mate?: number;
    bestMove: string;
  };
  metadata?: {
    opening?: string;
    phase?: 'opening' | 'middlegame' | 'endgame';
    difficulty?: number;
  };
}

export interface AICoachTestCase {
  scenario: string;
  userLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  position: string;
  move: string;
  expectedResponse: {
    explanation: string;
    relevanceScore: number;
    educationalValue: number;
    language?: string;
  };
}

export interface PuzzleTestCase {
  id: string;
  position: string;
  solution: string[];
  rating: number;
  themes: string[];
  expectedSolveTime: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
}

export interface PerformanceTestScenario {
  name: string;
  virtualUsers: number;
  duration: string;
  rampUp?: string;
  rampDown?: string;
  thresholds: {
    responseTime: {
      p95: number;
      p99: number;
    };
    errorRate: number;
    throughput: number;
  };
}

export interface ContractTestDefinition {
  consumer: string;
  provider: string;
  interactions: ContractInteraction[];
  stateHandlers?: Record<string, () => Promise<void>>;
}

export interface ContractInteraction {
  description: string;
  state?: string;
  request: {
    method: string;
    path: string;
    headers?: Record<string, string>;
    body?: any;
  };
  response: {
    status: number;
    headers?: Record<string, string>;
    body?: any;
  };
}

export interface E2ETestScenario {
  name: string;
  description: string;
  steps: E2EStep[];
  prerequisites?: string[];
  cleanup?: E2EStep[];
  browser?: 'chromium' | 'firefox' | 'webkit';
  viewport?: 'desktop' | 'tablet' | 'mobile';
  accessibility?: boolean;
}

export interface E2EStep {
  action: string;
  target?: string;
  value?: string;
  expected?: string;
  timeout?: number;
  screenshot?: boolean;
}

export interface ChessEngineTestSuite {
  engine: string;
  version: string;
  testPositions: ChessTestPosition[];
  performanceTests: EnginePerformanceTest[];
  accuracyTests: EngineAccuracyTest[];
}

export interface ChessTestPosition {
  fen: string;
  description: string;
  expectedBestMove?: string;
  expectedEvaluation?: number;
  timeLimit: number;
  depth: number;
}

export interface EnginePerformanceTest {
  name: string;
  positions: string[];
  depth: number;
  timeLimit: number;
  expectedNodesPerSecond: number;
  expectedAccuracy: number;
}

export interface EngineAccuracyTest {
  name: string;
  testSuite: string; // EPD file or test suite name
  expectedAccuracy: number;
  timePerPosition: number;
  positions: number;
}

export interface TestEnvironmentConfig {
  database: {
    host: string;
    port: number;
    database: string;
    username: string;
    password: string;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
  };
  chessEngine: {
    binary: string;
    threads: number;
    hashSize: number;
    timeControl: number;
  };
  api: {
    baseUrl: string;
    timeout: number;
    retries: number;
  };
  auth: {
    testUser: {
      email: string;
      password: string;
    };
    jwtSecret: string;
  };
}

export interface QualityMetrics {
  codeQuality: {
    complexity: number;
    maintainability: number;
    technical_debt: number;
  };
  testQuality: {
    coverage: CoverageMetrics;
    mutationScore: number;
    testReliability: number;
  };
  chessQuality: {
    engineAccuracy: number;
    positionValidation: number;
    moveValidation: number;
    gameStateIntegrity: number;
  };
  performance: {
    responseTime: PerformanceMetrics;
    throughput: number;
    resourceUsage: {
      cpu: number;
      memory: number;
      disk: number;
    };
  };
}

export interface ReportTemplate {
  name: string;
  format: 'html' | 'json' | 'markdown' | 'pdf';
  sections: ReportSection[];
  styling?: {
    theme: 'light' | 'dark' | 'chess';
    colors: Record<string, string>;
    fonts: Record<string, string>;
  };
}

export interface ReportSection {
  title: string;
  type: 'summary' | 'metrics' | 'chart' | 'table' | 'text';
  data: any;
  options?: Record<string, any>;
}

export interface TestDataGenerator {
  chessPositions: {
    generate: (count: number, type: 'random' | 'tactical' | 'endgame') => string[];
    validate: (fen: string) => boolean;
  };
  gameData: {
    generateGame: (moves?: number) => { moves: string[]; pgn: string };
    generateUser: () => { email: string; password: string; profile: any };
  };
  puzzles: {
    generatePuzzle: (difficulty: string) => PuzzleTestCase;
    generatePuzzleSet: (count: number, themes: string[]) => PuzzleTestCase[];
  };
}