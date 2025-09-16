/**
 * Test data fixtures for consistent testing across the platform
 */

export const TEST_USERS = {
  STUDENT: {
    id: 'test-student-id',
    clerkId: 'clerk-student-123',
    email: 'student@test.com',
    firstName: 'Test',
    lastName: 'Student',
    rating: 1200,
    subscriptionTier: 'FREE' as const,
  },
  PREMIUM_USER: {
    id: 'test-premium-id',
    clerkId: 'clerk-premium-123',
    email: 'premium@test.com',
    firstName: 'Premium',
    lastName: 'User',
    rating: 1500,
    subscriptionTier: 'PREMIUM' as const,
  },
  TEACHER: {
    id: 'test-teacher-id',
    clerkId: 'clerk-teacher-123',
    email: 'teacher@test.com',
    firstName: 'Test',
    lastName: 'Teacher',
    rating: 1800,
    subscriptionTier: 'COACH' as const,
  },
} as const

export const TEST_ORGANIZATIONS = {
  SCHOOL: {
    id: 'test-school-id',
    name: 'Test Chess School',
    type: 'SCHOOL' as const,
    ownerId: TEST_USERS.TEACHER.id,
    settings: {
      allowSelfRegistration: true,
      requireApproval: false,
    },
  },
  CLUB: {
    id: 'test-club-id',
    name: 'Test Chess Club',
    type: 'CLUB' as const,
    ownerId: TEST_USERS.PREMIUM_USER.id,
    settings: {
      allowSelfRegistration: false,
      requireApproval: true,
    },
  },
} as const

export const TEST_GAMES = {
  COMPLETED_GAME: {
    id: 'test-game-1',
    whitePlayerId: TEST_USERS.PREMIUM_USER.id,
    blackPlayerId: TEST_USERS.STUDENT.id,
    result: 'WHITE_WINS' as const,
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 1-0',
    fen: 'r1bq1rk1/2pnbppp/p2p1n2/1p2p3/3PP3/1BP2N1P/PP3PP1/RNBQR1K1 w - - 0 11',
    timeControl: '10+0',
    rated: true,
    startedAt: new Date('2024-01-01T10:00:00Z'),
    endedAt: new Date('2024-01-01T10:45:00Z'),
  },
  ONGOING_GAME: {
    id: 'test-game-2',
    whitePlayerId: TEST_USERS.TEACHER.id,
    blackPlayerId: TEST_USERS.STUDENT.id,
    result: 'ONGOING' as const,
    pgn: '1. d4 d5 2. c4',
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
    timeControl: '15+10',
    rated: true,
    startedAt: new Date('2024-01-01T14:00:00Z'),
  },
} as const

export const TEST_PUZZLES = {
  TACTICAL_PUZZLE: {
    id: 'test-puzzle-1',
    title: 'Fork the King and Queen',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    solution: ['Nd5'],
    themes: ['fork', 'knight'],
    difficulty: 1200,
    rating: 1250,
    description: 'Find the knight fork that wins material',
  },
  ENDGAME_PUZZLE: {
    id: 'test-puzzle-2',
    title: 'King and Queen vs King',
    fen: '8/8/8/8/8/8/3k4/3K1Q2 w - - 0 1',
    solution: ['Qd3+', 'Kc1', 'Qc3+', 'Kb1', 'Qb3+', 'Ka1', 'Qb2#'],
    themes: ['endgame', 'checkmate'],
    difficulty: 1000,
    rating: 1100,
    description: 'Deliver checkmate with Queen and King',
  },
} as const

export const TEST_TRAINING_SESSIONS = {
  COMPLETED_SESSION: {
    id: 'test-session-1',
    userId: TEST_USERS.STUDENT.id,
    type: 'PUZZLES' as const,
    duration: 1800, // 30 minutes
    problemsSolved: 15,
    accuracy: 0.73,
    averageTime: 120,
    performance: {
      tactical: 85,
      positional: 60,
      endgame: 70,
    },
    startedAt: new Date('2024-01-01T16:00:00Z'),
    completedAt: new Date('2024-01-01T16:30:00Z'),
  },
  ADAPTIVE_SESSION: {
    id: 'test-session-2',
    userId: TEST_USERS.PREMIUM_USER.id,
    type: 'ADAPTIVE' as const,
    duration: 2400, // 40 minutes
    problemsSolved: 20,
    accuracy: 0.85,
    averageTime: 90,
    performance: {
      tactical: 90,
      positional: 80,
      endgame: 85,
    },
    startedAt: new Date('2024-01-01T18:00:00Z'),
    completedAt: new Date('2024-01-01T18:40:00Z'),
  },
} as const

export const TEST_ANALYSIS = {
  GAME_ANALYSIS: {
    id: 'test-analysis-1',
    gameId: TEST_GAMES.COMPLETED_GAME.id,
    userId: TEST_USERS.PREMIUM_USER.id,
    engineDepth: 20,
    accuracy: {
      white: 0.85,
      black: 0.72,
    },
    mistakes: [
      {
        moveNumber: 8,
        color: 'black',
        move: 'Bd6',
        evaluation: -0.5,
        bestMove: 'Bb7',
        bestEvaluation: -0.1,
        severity: 'MISTAKE',
      },
    ],
    criticalMoments: [
      {
        moveNumber: 15,
        evaluation: 2.1,
        description: 'Decisive material advantage gained',
      },
    ],
    openingName: 'Ruy Lopez: Morphy Defense',
    analysisTime: 45000,
    createdAt: new Date('2024-01-01T11:00:00Z'),
  },
} as const

export const TEST_SUBSCRIPTIONS = {
  ACTIVE_PREMIUM: {
    id: 'test-sub-1',
    userId: TEST_USERS.PREMIUM_USER.id,
    stripeSubscriptionId: 'sub_test_premium_123',
    tier: 'PREMIUM' as const,
    status: 'ACTIVE' as const,
    currentPeriodStart: new Date('2024-01-01T00:00:00Z'),
    currentPeriodEnd: new Date('2024-02-01T00:00:00Z'),
    cancelAtPeriodEnd: false,
  },
  CANCELLED_SUBSCRIPTION: {
    id: 'test-sub-2',
    userId: TEST_USERS.STUDENT.id,
    stripeSubscriptionId: 'sub_test_cancelled_456',
    tier: 'STUDENT' as const,
    status: 'CANCELLED' as const,
    currentPeriodStart: new Date('2024-01-01T00:00:00Z'),
    currentPeriodEnd: new Date('2024-02-01T00:00:00Z'),
    cancelAtPeriodEnd: true,
    cancelledAt: new Date('2024-01-15T00:00:00Z'),
  },
} as const

export const TEST_AI_RESPONSES = {
  MOVE_EXPLANATION: {
    prompt: 'Explain why Nf3 is a good opening move',
    response: 'Nf3 is an excellent opening move because it develops the knight toward the center, controls important central squares (e5 and d4), and prepares for kingside castling. This move follows fundamental opening principles of piece development and center control.',
    context: {
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      userRating: 1200,
      move: 'Nf3',
    },
  },
  POSITION_ANALYSIS: {
    prompt: 'Analyze this position and suggest a plan',
    response: 'In this position, White has a slight advantage due to better piece activity and space in the center. I recommend focusing on: 1) Completing development with Be2 and O-O, 2) Putting pressure on the d5 pawn with moves like Re1 and Bf4, 3) Looking for tactical opportunities involving the knight on f3.',
    context: {
      fen: 'rnbqk2r/ppp2ppp/4pn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 0 6',
      userRating: 1500,
    },
  },
} as const

// Mock API responses
export const MOCK_API_RESPONSES = {
  STRIPE_CUSTOMER: {
    id: 'cus_test_123',
    email: TEST_USERS.PREMIUM_USER.email,
    subscriptions: {
      data: [
        {
          id: 'sub_test_premium_123',
          status: 'active',
          current_period_start: 1704067200, // 2024-01-01
          current_period_end: 1706745600,   // 2024-02-01
        },
      ],
    },
  },
  ANTHROPIC_RESPONSE: {
    content: [
      {
        type: 'text',
        text: TEST_AI_RESPONSES.MOVE_EXPLANATION.response,
      },
    ],
    usage: {
      input_tokens: 150,
      output_tokens: 85,
    },
  },
} as const

// Helper functions for creating test data
export function createTestUser(overrides: Partial<typeof TEST_USERS.STUDENT> = {}) {
  return {
    ...TEST_USERS.STUDENT,
    ...overrides,
  }
}

export function createTestGame(overrides: Partial<typeof TEST_GAMES.COMPLETED_GAME> = {}) {
  return {
    ...TEST_GAMES.COMPLETED_GAME,
    ...overrides,
  }
}

export function createTestPuzzle(overrides: Partial<typeof TEST_PUZZLES.TACTICAL_PUZZLE> = {}) {
  return {
    ...TEST_PUZZLES.TACTICAL_PUZZLE,
    ...overrides,
  }
}