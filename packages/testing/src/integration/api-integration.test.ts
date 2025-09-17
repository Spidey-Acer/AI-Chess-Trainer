import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { setupTestDatabase, teardownTestDatabase } from '../utils/database-utils';
import { createTestServer } from '../utils/test-server';
import { ChessTestFixtures } from '../fixtures/chess-fixtures';
import request from 'supertest';
import type { Application } from 'express';

describe('API Integration Tests', () => {
  let app: Application;
  let testUser: any;
  let authToken: string;

  beforeEach(async () => {
    // Set up test database
    await setupTestDatabase();

    // Create test server
    app = await createTestServer();

    // Create test user and get auth token
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'test123456',
        username: 'testuser',
        firstName: 'Test',
        lastName: 'User',
      });

    testUser = registerResponse.body.user;
    authToken = registerResponse.body.accessToken;
  });

  afterEach(async () => {
    await teardownTestDatabase();
  });

  describe('Authentication Flow', () => {
    test('should register new user successfully', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'password123',
          username: 'newuser',
          firstName: 'New',
          lastName: 'User',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body.user.email).toBe('newuser@example.com');
    });

    test('should login existing user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'test123456',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.id).toBe(testUser.id);
    });

    test('should refresh access token', async () => {
      // Get refresh token
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'test123456',
        });

      const refreshToken = loginResponse.body.refreshToken;

      // Use refresh token to get new access token
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body.accessToken).not.toBe(authToken);
    });

    test('should logout user', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);

      // Should not be able to use token after logout
      const protectedResponse = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(protectedResponse.status).toBe(401);
    });

    test('should protect routes requiring authentication', async () => {
      const protectedRoutes = [
        '/api/auth/me',
        '/api/games',
        '/api/analysis',
        '/api/puzzles/daily',
      ];

      for (const route of protectedRoutes) {
        const response = await request(app).get(route);
        expect(response.status).toBe(401);
      }
    });
  });

  describe('Chess Game Management', () => {
    test('should create new game', async () => {
      const response = await request(app)
        .post('/api/games')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          mode: 'analysis',
          timeControl: { initial: 600, increment: 5 },
          startPosition: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.position.fen).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
      expect(response.body.players.white.id).toBe(testUser.id);
    });

    test('should make move in game', async () => {
      // Create game
      const gameResponse = await request(app)
        .post('/api/games')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          mode: 'analysis',
          timeControl: { initial: 600, increment: 5 },
        });

      const gameId = gameResponse.body.id;

      // Make move
      const moveResponse = await request(app)
        .post(`/api/games/${gameId}/moves`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ move: 'e4' });

      expect(moveResponse.status).toBe(200);
      expect(moveResponse.body.move.san).toBe('e4');
      expect(moveResponse.body.position.turn).toBe('b');
    });

    test('should reject illegal moves', async () => {
      // Create game
      const gameResponse = await request(app)
        .post('/api/games')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ mode: 'analysis' });

      const gameId = gameResponse.body.id;

      // Try illegal move
      const moveResponse = await request(app)
        .post(`/api/games/${gameId}/moves`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ move: 'e5' }); // Illegal from starting position

      expect(moveResponse.status).toBe(400);
      expect(moveResponse.body.error).toContain('illegal');
    });

    test('should get game history', async () => {
      // Create and play a game
      const gameResponse = await request(app)
        .post('/api/games')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ mode: 'analysis' });

      const gameId = gameResponse.body.id;

      // Make several moves
      await request(app)
        .post(`/api/games/${gameId}/moves`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ move: 'e4' });

      await request(app)
        .post(`/api/games/${gameId}/moves`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ move: 'e5' });

      // Get game
      const response = await request(app)
        .get(`/api/games/${gameId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.moves).toHaveLength(2);
      expect(response.body.moves[0].san).toBe('e4');
      expect(response.body.moves[1].san).toBe('e5');
    });

    test('should export game as PGN', async () => {
      // Create and play a game
      const gameResponse = await request(app)
        .post('/api/games')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ mode: 'analysis' });

      const gameId = gameResponse.body.id;

      // Make moves
      await request(app)
        .post(`/api/games/${gameId}/moves`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ move: 'e4' });

      await request(app)
        .post(`/api/games/${gameId}/moves`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ move: 'e5' });

      // Export PGN
      const response = await request(app)
        .get(`/api/games/${gameId}/pgn`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.pgn).toBeValidPgn();
      expect(response.body.pgn).toContain('1. e4 e5');
    });
  });

  describe('Chess Position Analysis', () => {
    test('should analyze chess position', async () => {
      const position = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';

      const response = await request(app)
        .post('/api/analysis/position')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          fen: position,
          depth: 15,
          multiPv: 3,
        });

      expect(response.status).toBe(200);
      expect(response.body).toBeValidAnalysis();
      expect(response.body.bestMove).toBeDefined();
      expect(response.body.evaluation).toBeDefined();
      expect(response.body.principalVariation).toBeInstanceOf(Array);
    });

    test('should get opening book information', async () => {
      const response = await request(app)
        .post('/api/analysis/opening')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          moves: ['e4', 'e5', 'Nf3'],
        });

      expect(response.status).toBe(200);
      expect(response.body.opening).toBeDefined();
      expect(response.body.variation).toBeDefined();
      expect(response.body.statistics).toBeDefined();
      expect(response.body.nextMoves).toBeInstanceOf(Array);
    });

    test('should find tactical patterns', async () => {
      const tacticalPosition = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

      const response = await request(app)
        .post('/api/analysis/tactics')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ fen: tacticalPosition });

      expect(response.status).toBe(200);
      expect(response.body.tactics).toBeInstanceOf(Array);
      if (response.body.tactics.length > 0) {
        expect(response.body.tactics[0]).toHaveProperty('type');
        expect(response.body.tactics[0]).toHaveProperty('squares');
        expect(response.body.tactics[0]).toHaveProperty('solution');
      }
    });

    test('should validate analysis input', async () => {
      const invalidInputs = [
        { fen: 'invalid-fen' },
        { fen: '', depth: -1 },
        { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', depth: 100 },
      ];

      for (const input of invalidInputs) {
        const response = await request(app)
          .post('/api/analysis/position')
          .set('Authorization', `Bearer ${authToken}`)
          .send(input);

        expect(response.status).toBe(400);
        expect(response.body.error).toBeDefined();
      }
    });
  });

  describe('AI Coach Integration', () => {
    test('should get move explanation', async () => {
      const response = await request(app)
        .post('/api/coach/explain-move')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          position: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
          move: 'e4',
          userLevel: 'intermediate',
        });

      expect(response.status).toBe(200);
      expect(response.body.explanation).toBeDefined();
      expect(response.body.relevanceScore).toBeGreaterThan(0);
      expect(response.body.complexityLevel).toBeDefined();
    });

    test('should get position guidance', async () => {
      const response = await request(app)
        .post('/api/coach/position-guidance')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          position: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
          userLevel: 'intermediate',
        });

      expect(response.status).toBe(200);
      expect(response.body.strategicThemes).toBeInstanceOf(Array);
      expect(response.body.recommendations).toBeInstanceOf(Array);
      expect(response.body.nextMoves).toBeInstanceOf(Array);
    });

    test('should handle conversation context', async () => {
      // Start conversation
      const response1 = await request(app)
        .post('/api/coach/explain-move')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          position: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
          move: 'e4',
          userLevel: 'intermediate',
          conversationId: 'test-conversation-1',
        });

      expect(response1.status).toBe(200);
      const conversationId = response1.body.conversationId;

      // Continue conversation
      const response2 = await request(app)
        .post('/api/coach/explain-move')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          position: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
          move: 'Nf3',
          userLevel: 'intermediate',
          conversationId,
        });

      expect(response2.status).toBe(200);
      expect(response2.body.contextualReferences).toBeDefined();
    });
  });

  describe('User Progress and Statistics', () => {
    test('should get user statistics', async () => {
      const response = await request(app)
        .get('/api/users/me/statistics')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('gamesPlayed');
      expect(response.body).toHaveProperty('winRate');
      expect(response.body).toHaveProperty('averageRating');
      expect(response.body).toHaveProperty('puzzlesSolved');
      expect(response.body).toHaveProperty('studyTime');
    });

    test('should update user rating', async () => {
      const response = await request(app)
        .put('/api/users/me/rating')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ rating: 1500, ratingType: 'blitz' });

      expect(response.status).toBe(200);
      expect(response.body.rating).toBe(1500);
    });

    test('should get learning progress', async () => {
      const response = await request(app)
        .get('/api/users/me/progress')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('currentLevel');
      expect(response.body).toHaveProperty('skillAreas');
      expect(response.body).toHaveProperty('recommendations');
      expect(response.body.skillAreas).toBeInstanceOf(Array);
    });
  });

  describe('Puzzle System', () => {
    test('should get daily puzzle', async () => {
      const response = await request(app)
        .get('/api/puzzles/daily')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.position).toBeValidFen();
      expect(response.body.solution).toBeInstanceOf(Array);
      expect(response.body.difficulty).toMatch(/beginner|intermediate|advanced|expert/);
      expect(response.body.theme).toBeDefined();
    });

    test('should submit puzzle solution', async () => {
      // Get puzzle
      const puzzleResponse = await request(app)
        .get('/api/puzzles/daily')
        .set('Authorization', `Bearer ${authToken}`);

      const puzzleId = puzzleResponse.body.id;

      // Submit solution
      const response = await request(app)
        .post(`/api/puzzles/${puzzleId}/solve`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          moves: ['Qh5+'], // Example solution
          timeSpent: 30000, // 30 seconds
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('correct');
      expect(response.body).toHaveProperty('rating');
      expect(response.body).toHaveProperty('explanation');
    });

    test('should get personalized puzzles', async () => {
      const response = await request(app)
        .get('/api/puzzles/personalized')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          theme: 'tactics',
          difficulty: 'intermediate',
          count: 5,
        });

      expect(response.status).toBe(200);
      expect(response.body.puzzles).toBeInstanceOf(Array);
      expect(response.body.puzzles).toHaveLength(5);

      response.body.puzzles.forEach((puzzle: any) => {
        expect(puzzle.position).toBeValidFen();
        expect(puzzle.difficulty).toBe('intermediate');
      });
    });
  });

  describe('Subscription and Payment', () => {
    test('should get subscription plans', async () => {
      const response = await request(app)
        .get('/api/subscriptions/plans')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.plans).toBeInstanceOf(Array);
      expect(response.body.plans.length).toBeGreaterThan(0);

      response.body.plans.forEach((plan: any) => {
        expect(plan).toHaveProperty('id');
        expect(plan).toHaveProperty('name');
        expect(plan).toHaveProperty('price');
        expect(plan).toHaveProperty('features');
      });
    });

    test('should create payment intent', async () => {
      const response = await request(app)
        .post('/api/payments/create-intent')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planId: 'premium',
          paymentMethod: 'card',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('clientSecret');
      expect(response.body).toHaveProperty('publishableKey');
    });

    test('should handle webhook events', async () => {
      const webhookEvent = {
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_test_123',
            amount: 1499,
            currency: 'usd',
            metadata: {
              userId: testUser.id,
              planId: 'premium',
            },
          },
        },
      };

      const response = await request(app)
        .post('/api/webhooks/stripe')
        .send(webhookEvent)
        .set('Stripe-Signature', 'test-signature');

      expect(response.status).toBe(200);
    });
  });

  describe('Error Handling', () => {
    test('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/games')
        .set('Authorization', `Bearer ${authToken}`)
        .set('Content-Type', 'application/json')
        .send('{ invalid json }');

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid JSON');
    });

    test('should handle missing required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          // Missing password and other required fields
        });

      expect(response.status).toBe(400);
      expect(response.body.errors).toBeInstanceOf(Array);
    });

    test('should handle rate limiting', async () => {
      // Make many requests quickly
      const promises = Array.from({ length: 100 }, () =>
        request(app)
          .get('/api/puzzles/daily')
          .set('Authorization', `Bearer ${authToken}`)
      );

      const responses = await Promise.all(promises);

      // Some should be rate limited
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });

    test('should handle database connection errors gracefully', async () => {
      // Mock database connection failure
      vi.mock('../utils/database-utils', () => ({
        setupTestDatabase: vi.fn().mockRejectedValue(new Error('DB Connection Failed')),
        teardownTestDatabase: vi.fn(),
      }));

      const response = await request(app)
        .get('/api/users/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(503);
      expect(response.body.error).toContain('Service Temporarily Unavailable');
    });
  });

  describe('Performance Requirements', () => {
    test('should respond to health check quickly', async () => {
      const start = performance.now();
      const response = await request(app).get('/api/health');
      const responseTime = performance.now() - start;

      expect(response.status).toBe(200);
      expect(responseTime).toBeLessThan(100); // Less than 100ms
      expect(response.body.status).toBe('healthy');
    });

    test('should handle concurrent requests efficiently', async () => {
      const concurrentRequests = 50;
      const start = performance.now();

      const promises = Array.from({ length: concurrentRequests }, () =>
        request(app)
          .get('/api/puzzles/daily')
          .set('Authorization', `Bearer ${authToken}`)
      );

      const responses = await Promise.all(promises);
      const totalTime = performance.now() - start;

      // All requests should succeed
      responses.forEach(response => {
        expect(response.status).toBe(200);
      });

      // Average response time should be reasonable
      const avgResponseTime = totalTime / concurrentRequests;
      expect(avgResponseTime).toBeLessThan(500); // Less than 500ms average
    });
  });
});