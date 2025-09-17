import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { Pact, Matchers } from '@pact-foundation/pact';
import { ChessEngineService } from '@chessmind/chess-engine';
import { AICoachService } from '@chessmind/ai-coach';

const { like, eachLike, term, integer, boolean, string } = Matchers;

// Contract testing for external service integrations
describe('API Contract Tests', () => {
  let provider: Pact;

  beforeEach(() => {
    provider = new Pact({
      consumer: 'chessmind-frontend',
      provider: 'chessmind-backend',
      port: 1234,
      log: './test-results/pact.log',
      dir: './test-results/pacts',
      logLevel: 'INFO',
    });

    return provider.setup();
  });

  afterEach(() => {
    return provider.finalize();
  });

  describe('Authentication API Contracts', () => {
    test('should register new user', async () => {
      const expectedResponse = {
        user: {
          id: like('user_123'),
          email: like('test@example.com'),
          username: like('testuser'),
          firstName: like('Test'),
          lastName: like('User'),
          rating: integer(1200),
          isVerified: boolean(false),
          createdAt: like('2024-01-15T10:30:00Z'),
        },
        accessToken: term({
          generate: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
          matcher: '^[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
        }),
        refreshToken: term({
          generate: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.refresh_token_example',
          matcher: '^[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
        }),
      };

      await provider.addInteraction({
        state: 'new user registration',
        uponReceiving: 'a request to register a new user',
        withRequest: {
          method: 'POST',
          path: '/api/auth/register',
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            email: 'test@example.com',
            password: 'test123456',
            username: 'testuser',
            firstName: 'Test',
            lastName: 'User',
          },
        },
        willRespondWith: {
          status: 201,
          headers: {
            'Content-Type': 'application/json',
          },
          body: expectedResponse,
        },
      });

      const response = await fetch('http://localhost:1234/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'test123456',
          username: 'testuser',
          firstName: 'Test',
          lastName: 'User',
        }),
      });

      const result = await response.json();

      expect(response.status).toBe(201);
      expect(result.user.email).toBe('test@example.com');
      expect(result.accessToken).toMatch(/^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/);
    });

    test('should authenticate existing user', async () => {
      await provider.addInteraction({
        state: 'user exists',
        uponReceiving: 'a login request',
        withRequest: {
          method: 'POST',
          path: '/api/auth/login',
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            email: 'existing@example.com',
            password: 'password123',
          },
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            user: {
              id: like('user_456'),
              email: like('existing@example.com'),
              username: like('existinguser'),
              rating: integer(1350),
              isVerified: boolean(true),
            },
            accessToken: term({
              generate: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.user_token',
              matcher: '^[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
            refreshToken: term({
              generate: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.refresh_token',
              matcher: '^[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'existing@example.com',
          password: 'password123',
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.user.email).toBe('existing@example.com');
    });
  });

  describe('Chess Game API Contracts', () => {
    test('should create new chess game', async () => {
      await provider.addInteraction({
        state: 'authenticated user',
        uponReceiving: 'a request to create a new game',
        withRequest: {
          method: 'POST',
          path: '/api/games',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
          body: {
            mode: 'analysis',
            timeControl: {
              initial: integer(600),
              increment: integer(5),
            },
          },
        },
        willRespondWith: {
          status: 201,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            id: like('game_123456'),
            mode: like('analysis'),
            position: {
              fen: like('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'),
              turn: like('w'),
              castling: {
                whiteKingside: boolean(true),
                whiteQueenside: boolean(true),
                blackKingside: boolean(true),
                blackQueenside: boolean(true),
              },
              halfmove: integer(0),
              fullmove: integer(1),
            },
            players: {
              white: {
                id: like('user_123'),
                name: like('Test User'),
                timeRemaining: integer(600),
              },
              black: {
                id: like('ai_engine'),
                name: like('ChessMind AI'),
                timeRemaining: integer(600),
              },
            },
            status: like('active'),
            createdAt: like('2024-01-15T10:30:00Z'),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/games', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
        body: JSON.stringify({
          mode: 'analysis',
          timeControl: {
            initial: 600,
            increment: 5,
          },
        }),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result.position.fen).toMatch(/^[rnbqkpRNBQKP1-8\/]+\s+[wb]\s+[KQkq-]+\s+[a-h1-8-]+\s+\d+\s+\d+$/);
    });

    test('should make chess move', async () => {
      await provider.addInteraction({
        state: 'active game exists',
        uponReceiving: 'a request to make a move',
        withRequest: {
          method: 'POST',
          path: term({
            generate: '/api/games/game_123456/moves',
            matcher: '^/api/games/[a-zA-Z0-9_]+/moves$',
          }),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
          body: {
            move: like('e4'),
          },
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            move: {
              san: like('e4'),
              uci: like('e2e4'),
              from: like('e2'),
              to: like('e4'),
              piece: like('p'),
              captured: null,
              promotion: null,
              flags: eachLike('n'),
            },
            position: {
              fen: like('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'),
              turn: like('b'),
              inCheck: boolean(false),
              isCheckmate: boolean(false),
              isStalemate: boolean(false),
            },
            gameStatus: like('active'),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/games/game_123456/moves', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
        body: JSON.stringify({
          move: 'e4',
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.move.san).toBe('e4');
      expect(result.position.turn).toBe('b');
    });
  });

  describe('Chess Analysis API Contracts', () => {
    test('should analyze chess position', async () => {
      await provider.addInteraction({
        state: 'authenticated user',
        uponReceiving: 'a request to analyze a position',
        withRequest: {
          method: 'POST',
          path: '/api/analysis/position',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
          body: {
            fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
            depth: integer(15),
            multiPv: integer(3),
          },
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            evaluation: {
              type: like('cp'),
              value: integer(25),
            },
            bestMove: term({
              generate: 'e7e5',
              matcher: '^[a-h][1-8][a-h][1-8][qrbn]?$',
            }),
            principalVariation: eachLike(term({
              generate: 'e7e5',
              matcher: '^[a-h][1-8][a-h][1-8][qrbn]?$',
            })),
            depth: integer(15),
            nodes: integer(1500000),
            nps: integer(750000),
            time: integer(2000),
            multiPv: eachLike({
              evaluation: {
                type: like('cp'),
                value: integer(25),
              },
              move: term({
                generate: 'e7e5',
                matcher: '^[a-h][1-8][a-h][1-8][qrbn]?$',
              }),
              pv: eachLike(term({
                generate: 'e7e5',
                matcher: '^[a-h][1-8][a-h][1-8][qrbn]?$',
              })),
            }),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/analysis/position', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
        body: JSON.stringify({
          fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
          depth: 15,
          multiPv: 3,
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.bestMove).toMatch(/^[a-h][1-8][a-h][1-8][qrbn]?$/);
      expect(result.depth).toBe(15);
    });

    test('should get opening book information', async () => {
      await provider.addInteraction({
        state: 'authenticated user',
        uponReceiving: 'a request for opening information',
        withRequest: {
          method: 'POST',
          path: '/api/analysis/opening',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
          body: {
            moves: eachLike('e4'),
          },
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            opening: {
              eco: like('B00'),
              name: like('King\'s Pawn'),
              variation: like(''),
            },
            statistics: {
              white: integer(2543),
              black: integer(1876),
              draws: integer(1234),
              whiteWinRate: like(0.42),
              blackWinRate: like(0.31),
              drawRate: like(0.27),
            },
            nextMoves: eachLike({
              move: like('e5'),
              san: like('e5'),
              frequency: integer(1876),
              winRate: like(0.31),
            }),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/analysis/opening', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
        body: JSON.stringify({
          moves: ['e4'],
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.opening.name).toBeDefined();
      expect(result.statistics.whiteWinRate).toBeGreaterThan(0);
    });
  });

  describe('AI Coach API Contracts', () => {
    test('should explain chess move', async () => {
      await provider.addInteraction({
        state: 'authenticated user',
        uponReceiving: 'a request for move explanation',
        withRequest: {
          method: 'POST',
          path: '/api/coach/explain-move',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
          body: {
            position: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
            move: 'e4',
            userLevel: like('intermediate'),
          },
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            explanation: like('The move e4 is excellent because it controls the center squares d5 and f5, develops quickly, and opens lines for the bishop and queen.'),
            relevanceScore: like(0.92),
            complexityLevel: integer(3),
            keyPoints: eachLike('Controls center'),
            strategicThemes: eachLike('center control'),
            followUpSuggestions: eachLike('Consider developing your knights next'),
            conversationId: like('conv_123456'),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/coach/explain-move', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
        body: JSON.stringify({
          position: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
          move: 'e4',
          userLevel: 'intermediate',
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.explanation).toContain('e4');
      expect(result.relevanceScore).toBeGreaterThan(0.8);
    });
  });

  describe('Puzzle API Contracts', () => {
    test('should get daily puzzle', async () => {
      await provider.addInteraction({
        state: 'authenticated user',
        uponReceiving: 'a request for the daily puzzle',
        withRequest: {
          method: 'GET',
          path: '/api/puzzles/daily',
          headers: {
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            id: like('puzzle_daily_20240115'),
            position: term({
              generate: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
              matcher: '^[rnbqkpRNBQKP1-8\/]+\\s+[wb]\\s+[KQkq-]+\\s+[a-h1-8-]+\\s+\\d+\\s+\\d+$',
            }),
            solution: eachLike(term({
              generate: 'Nd5',
              matcher: '^[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?[+#]?$',
            })),
            theme: like('fork'),
            difficulty: like('intermediate'),
            rating: integer(1450),
            description: like('Find the best move for White'),
            moveCount: integer(3),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/puzzles/daily', {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.position).toMatch(/^[rnbqkpRNBQKP1-8\/]+\s+[wb]\s+[KQkq-]+\s+[a-h1-8-]+\s+\d+\s+\d+$/);
      expect(result.theme).toBeDefined();
    });

    test('should submit puzzle solution', async () => {
      await provider.addInteraction({
        state: 'puzzle exists',
        uponReceiving: 'a puzzle solution submission',
        withRequest: {
          method: 'POST',
          path: term({
            generate: '/api/puzzles/puzzle_123/solve',
            matcher: '^/api/puzzles/[a-zA-Z0-9_]+/solve$',
          }),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
          body: {
            moves: eachLike('Nd5'),
            timeSpent: integer(25000),
          },
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            correct: boolean(true),
            rating: integer(1485),
            ratingChange: integer(35),
            explanation: like('Excellent! The knight fork attacks both the king and queen, winning material.'),
            nextPuzzle: like('puzzle_124'),
            streak: integer(5),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/puzzles/puzzle_123/solve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
        body: JSON.stringify({
          moves: ['Nd5'],
          timeSpent: 25000,
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(typeof result.correct).toBe('boolean');
      expect(result.rating).toBeGreaterThan(0);
    });
  });

  describe('Payment API Contracts', () => {
    test('should create payment intent', async () => {
      await provider.addInteraction({
        state: 'authenticated user',
        uponReceiving: 'a request to create payment intent',
        withRequest: {
          method: 'POST',
          path: '/api/payments/create-intent',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
          body: {
            planId: like('premium'),
            paymentMethod: like('card'),
          },
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            clientSecret: term({
              generate: 'pi_1234567890_secret_abcdefghijk',
              matcher: '^pi_[a-zA-Z0-9]+_secret_[a-zA-Z0-9]+$',
            }),
            publishableKey: term({
              generate: 'pk_test_1234567890abcdefghijk',
              matcher: '^pk_(test|live)_[a-zA-Z0-9]+$',
            }),
            amount: integer(1499),
            currency: like('usd'),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/payments/create-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
        body: JSON.stringify({
          planId: 'premium',
          paymentMethod: 'card',
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.clientSecret).toMatch(/^pi_[a-zA-Z0-9]+_secret_[a-zA-Z0-9]+$/);
      expect(result.amount).toBe(1499);
    });
  });

  describe('Error Response Contracts', () => {
    test('should handle validation errors', async () => {
      await provider.addInteraction({
        state: 'validation error',
        uponReceiving: 'a request with invalid data',
        withRequest: {
          method: 'POST',
          path: '/api/games',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': term({
              generate: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
              matcher: '^Bearer [A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$',
            }),
          },
          body: {
            mode: 'invalid_mode',
            timeControl: {
              initial: -100, // Invalid negative time
            },
          },
        },
        willRespondWith: {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            error: like('Validation failed'),
            code: like('VALIDATION_ERROR'),
            details: eachLike({
              field: like('timeControl.initial'),
              message: like('Time control must be positive'),
              value: integer(-100),
            }),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/games', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token',
        },
        body: JSON.stringify({
          mode: 'invalid_mode',
          timeControl: {
            initial: -100,
          },
        }),
      });

      expect(response.status).toBe(400);
      const result = await response.json();
      expect(result.error).toBe('Validation failed');
      expect(result.details).toBeInstanceOf(Array);
    });

    test('should handle unauthorized access', async () => {
      await provider.addInteraction({
        state: 'unauthorized access',
        uponReceiving: 'a request without valid authentication',
        withRequest: {
          method: 'GET',
          path: '/api/users/me',
          headers: {
            'Authorization': 'Bearer invalid_token',
          },
        },
        willRespondWith: {
          status: 401,
          headers: {
            'Content-Type': 'application/json',
          },
          body: {
            error: like('Unauthorized'),
            code: like('INVALID_TOKEN'),
            message: like('Invalid or expired authentication token'),
          },
        },
      });

      const response = await fetch('http://localhost:1234/api/users/me', {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer invalid_token',
        },
      });

      expect(response.status).toBe(401);
      const result = await response.json();
      expect(result.code).toBe('INVALID_TOKEN');
    });
  });
});

// Webhook contract testing
describe('Webhook Contract Tests', () => {
  let provider: Pact;

  beforeEach(() => {
    provider = new Pact({
      consumer: 'stripe-webhooks',
      provider: 'chessmind-backend',
      port: 1235,
      log: './test-results/webhook-pact.log',
      dir: './test-results/pacts',
      logLevel: 'INFO',
    });

    return provider.setup();
  });

  afterEach(() => {
    return provider.finalize();
  });

  test('should handle Stripe payment success webhook', async () => {
    await provider.addInteraction({
      state: 'webhook endpoint ready',
      uponReceiving: 'a Stripe payment success webhook',
      withRequest: {
        method: 'POST',
        path: '/api/webhooks/stripe',
        headers: {
          'Content-Type': 'application/json',
          'Stripe-Signature': term({
            generate: 't=1234567890,v1=abcdef1234567890abcdef1234567890abcdef12',
            matcher: '^t=\\d+,v1=[a-f0-9]{40}.*$',
          }),
        },
        body: {
          id: like('evt_1234567890'),
          object: like('event'),
          type: like('payment_intent.succeeded'),
          data: {
            object: {
              id: term({
                generate: 'pi_1234567890abcdef',
                matcher: '^pi_[a-zA-Z0-9]+$',
              }),
              amount: integer(1499),
              currency: like('usd'),
              status: like('succeeded'),
              metadata: {
                userId: like('user_123'),
                planId: like('premium'),
              },
            },
          },
        },
      },
      willRespondWith: {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
        body: {
          received: boolean(true),
          processed: boolean(true),
        },
      },
    });

    const response = await fetch('http://localhost:1235/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': 't=1234567890,v1=abcdef1234567890abcdef1234567890abcdef12',
      },
      body: JSON.stringify({
        id: 'evt_1234567890',
        object: 'event',
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_1234567890abcdef',
            amount: 1499,
            currency: 'usd',
            status: 'succeeded',
            metadata: {
              userId: 'user_123',
              planId: 'premium',
            },
          },
        },
      }),
    });

    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.received).toBe(true);
  });
});