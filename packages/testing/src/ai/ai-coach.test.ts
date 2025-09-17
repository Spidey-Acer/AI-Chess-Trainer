import { describe, test, expect, beforeEach, vi } from 'vitest';
import { AICoachService } from '@chessmind/ai-coach';
import { ChessTestFixtures } from '../fixtures/chess-fixtures';
import fc from 'fast-check';

describe('AICoachService', () => {
  let aiCoach: AICoachService;
  let mockClaudeAPI: any;

  beforeEach(() => {
    // Mock Claude API responses
    mockClaudeAPI = {
      messages: {
        create: vi.fn(),
      },
    };

    aiCoach = new AICoachService({
      apiKey: 'test-key',
      model: 'claude-3-haiku-20240307',
    });

    // Inject mock
    (aiCoach as any).claudeClient = mockClaudeAPI;
  });

  describe('Natural Language Explanations', () => {
    test('should provide relevant move explanations', async () => {
      const position = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
      const move = 'e4';

      mockClaudeAPI.messages.create.mockResolvedValue({
        content: [{
          text: 'The move e4 is excellent because it controls the center squares d5 and f5, develops quickly, and opens lines for the bishop and queen.',
        }],
      });

      const explanation = await aiCoach.explainMove(position, move, 'intermediate');

      expect(explanation).toBeDefined();
      expect(explanation.content).toContain('e4');
      expect(explanation.content).toContain('center');
      expect(explanation.relevanceScore).toBeGreaterThan(0.8);
    });

    test('should adapt explanation complexity to user level', async () => {
      const position = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
      const move = 'e4';

      // Beginner explanation
      mockClaudeAPI.messages.create.mockResolvedValueOnce({
        content: [{
          text: 'This pawn move to e4 is good because it helps control the middle of the board.',
        }],
      });

      const beginnerExplanation = await aiCoach.explainMove(position, move, 'beginner');

      // Advanced explanation
      mockClaudeAPI.messages.create.mockResolvedValueOnce({
        content: [{
          text: 'The move 1.e4 exemplifies classical opening principles: central control, rapid piece development, and tactical flexibility. It opens the e1-h4 and e1-a5 diagonals.',
        }],
      });

      const advancedExplanation = await aiCoach.explainMove(position, move, 'advanced');

      expect(beginnerExplanation.complexityLevel).toBeLessThan(advancedExplanation.complexityLevel);
      expect(beginnerExplanation.readabilityScore).toBeGreaterThan(advancedExplanation.readabilityScore);
    });

    test('should maintain chess notation consistency', async () => {
      const positions = [
        { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1', move: 'e4' },
        { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', move: 'Nf3' },
        { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', move: 'Bc4' },
      ];

      const explanations = [];

      for (const pos of positions) {
        mockClaudeAPI.messages.create.mockResolvedValueOnce({
          content: [{
            text: `The move ${pos.move} is strategically sound.`,
          }],
        });

        const explanation = await aiCoach.explainMove(pos.fen, pos.move, 'intermediate');
        explanations.push(explanation);
      }

      // All explanations should use consistent notation
      explanations.forEach(explanation => {
        expect(explanation.notationStyle).toBe('algebraic');
        expect(explanation.content).toMatch(/[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](\+|#)?/);
      });
    });

    test('should detect and explain tactical patterns', async () => {
      const tacticalPositions = await ChessTestFixtures.getTacticalPositions();

      for (const position of tacticalPositions.slice(0, 5)) {
        mockClaudeAPI.messages.create.mockResolvedValue({
          content: [{
            text: `This position features a ${position.tactic} pattern. The key move exploits this tactical motif.`,
          }],
        });

        const explanation = await aiCoach.explainPosition(position.fen, 'intermediate');

        expect(explanation.tacticalElements).toContain(position.tactic);
        expect(explanation.content.toLowerCase()).toContain(position.tactic.toLowerCase());
      }
    });

    test('should provide strategic guidance', async () => {
      const strategicFen = 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQ1RK1 w - - 0 8';

      mockClaudeAPI.messages.create.mockResolvedValue({
        content: [{
          text: 'This middlegame position offers several strategic ideas: central pawn expansion, piece activity, and kingside attack preparation.',
        }],
      });

      const guidance = await aiCoach.provideStrategicGuidance(strategicFen, 'intermediate');

      expect(guidance.strategicThemes).toBeInstanceOf(Array);
      expect(guidance.strategicThemes.length).toBeGreaterThan(0);
      expect(guidance.recommendations).toBeInstanceOf(Array);
      expect(guidance.timeframe).toMatch(/short|medium|long/);
    });
  });

  describe('Multi-language Support', () => {
    test('should provide explanations in different languages', async () => {
      const position = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
      const move = 'e4';

      const languages = [
        { code: 'en', text: 'This move controls the center' },
        { code: 'es', text: 'Este movimiento controla el centro' },
        { code: 'fr', text: 'Ce mouvement contrôle le centre' },
        { code: 'de', text: 'Dieser Zug kontrolliert das Zentrum' },
      ];

      for (const lang of languages) {
        mockClaudeAPI.messages.create.mockResolvedValueOnce({
          content: [{ text: lang.text }],
        });

        const explanation = await aiCoach.explainMove(position, move, 'intermediate', lang.code);

        expect(explanation.language).toBe(lang.code);
        expect(explanation.content).toBe(lang.text);
      }
    });

    test('should maintain chess term consistency across languages', async () => {
      const chessTerms = {
        en: ['checkmate', 'castling', 'en passant', 'fork', 'pin'],
        es: ['jaque mate', 'enroque', 'al paso', 'tenedor', 'clavada'],
        fr: ['échec et mat', 'roque', 'en passant', 'fourchette', 'clouage'],
      };

      for (const [lang, terms] of Object.entries(chessTerms)) {
        mockClaudeAPI.messages.create.mockResolvedValue({
          content: [{
            text: `Analysis includes: ${terms.join(', ')}`,
          }],
        });

        const explanation = await aiCoach.explainPosition(
          'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
          'intermediate',
          lang
        );

        const terminology = await aiCoach.getChessTerminology(lang);
        terms.forEach(term => {
          expect(Object.values(terminology)).toContain(term);
        });
      }
    });
  });

  describe('Voice Recognition and Response', () => {
    test('should process voice commands accurately', async () => {
      const voiceCommands = [
        { input: 'knight to f3', expected: 'Nf3' },
        { input: 'pawn takes pawn', expected: 'exd5' }, // Context dependent
        { input: 'castle kingside', expected: 'O-O' },
        { input: 'queen to d1', expected: 'Qd1' },
      ];

      for (const command of voiceCommands) {
        const parsedMove = await aiCoach.parseVoiceCommand(
          command.input,
          'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
        );

        expect(parsedMove.confidence).toBeGreaterThan(0.8);
        if (command.expected !== 'exd5') { // Skip context-dependent one
          expect(parsedMove.move).toBe(command.expected);
        }
      }
    });

    test('should handle ambiguous voice commands', async () => {
      const ambiguousCommands = [
        'knight to d4',
        'bishop takes',
        'pawn to f file',
      ];

      for (const command of ambiguousCommands) {
        const result = await aiCoach.parseVoiceCommand(
          command,
          'rnbqk2r/ppp2ppp/3bpn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 2 6'
        );

        if (result.isAmbiguous) {
          expect(result.possibleMoves).toBeInstanceOf(Array);
          expect(result.possibleMoves.length).toBeGreaterThan(1);
          expect(result.clarificationNeeded).toBe(true);
        }
      }
    });

    test('should generate natural speech responses', async () => {
      mockClaudeAPI.messages.create.mockResolvedValue({
        content: [{
          text: 'That\'s an excellent move! It develops your knight and controls important central squares.',
        }],
      });

      const speechResponse = await aiCoach.generateSpeechResponse(
        'Nf3',
        'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
        'intermediate'
      );

      expect(speechResponse.text).toBeDefined();
      expect(speechResponse.naturalness).toBeGreaterThan(0.8);
      expect(speechResponse.audioLength).toBeGreaterThan(0);
      expect(speechResponse.emphasis).toBeInstanceOf(Array);
    });
  });

  describe('Conversation Context Maintenance', () => {
    test('should maintain conversation history', async () => {
      const conversationId = 'test-conversation-123';

      // First interaction
      mockClaudeAPI.messages.create.mockResolvedValueOnce({
        content: [{
          text: 'Great opening move! Let\'s continue developing.',
        }],
      });

      await aiCoach.explainMove(
        'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
        'e4',
        'intermediate',
        'en',
        { conversationId }
      );

      // Second interaction - should reference previous context
      mockClaudeAPI.messages.create.mockResolvedValueOnce({
        content: [{
          text: 'Following up on your previous e4, this move continues good development.',
        }],
      });

      const secondExplanation = await aiCoach.explainMove(
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
        'Nf3',
        'intermediate',
        'en',
        { conversationId }
      );

      const context = await aiCoach.getConversationContext(conversationId);
      expect(context.messageCount).toBe(2);
      expect(context.topics).toContain('opening principles');
      expect(secondExplanation.content).toContain('e4');
    });

    test('should adapt to user learning patterns', async () => {
      const userId = 'test-user-456';
      const learningHistory = {
        weakAreas: ['endgames', 'tactical patterns'],
        strongAreas: ['opening theory'],
        preferredExplanationStyle: 'visual',
        attentionSpan: 'medium',
      };

      // Set up user learning profile
      await aiCoach.updateLearningProfile(userId, learningHistory);

      mockClaudeAPI.messages.create.mockResolvedValue({
        content: [{
          text: 'Since you\'re working on tactical patterns, notice how this move creates a potential fork.',
        }],
      });

      const explanation = await aiCoach.explainMove(
        'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
        'd3',
        'intermediate',
        'en',
        { userId }
      );

      expect(explanation.personalization.weakAreasAddressed).toContain('tactical patterns');
      expect(explanation.content.toLowerCase()).toContain('fork');
    });

    test('should handle conversation timeouts gracefully', async () => {
      const oldConversationId = 'old-conversation-789';

      // Create old conversation context
      await aiCoach.startConversation(oldConversationId);

      // Simulate timeout (older than 30 minutes)
      const oldTimestamp = Date.now() - (31 * 60 * 1000);
      await aiCoach.updateConversationTimestamp(oldConversationId, oldTimestamp);

      mockClaudeAPI.messages.create.mockResolvedValue({
        content: [{
          text: 'Let\'s start fresh! This move opens up new possibilities.',
        }],
      });

      const explanation = await aiCoach.explainMove(
        'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
        'e4',
        'intermediate',
        'en',
        { conversationId: oldConversationId }
      );

      // Should start new conversation context
      expect(explanation.contextReset).toBe(true);
      expect(explanation.content).toContain('start fresh');
    });
  });

  describe('Performance and Accuracy Metrics', () => {
    test('should meet response time requirements', async () => {
      const position = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';

      mockClaudeAPI.messages.create.mockResolvedValue({
        content: [{ text: 'Quick response about the move.' }],
      });

      const start = performance.now();
      await aiCoach.explainMove(position, 'e4', 'intermediate');
      const responseTime = performance.now() - start;

      // Should respond within 2 seconds for cached responses
      expect(responseTime).toBeLessThan(2000);
    });

    test('should maintain explanation relevance scoring', async () => {
      const testCases = [
        {
          position: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
          move: 'e4',
          expectedTopics: ['center control', 'development', 'opening'],
        },
        {
          position: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
          move: 'd3',
          expectedTopics: ['defense', 'pawn structure', 'piece support'],
        },
      ];

      for (const testCase of testCases) {
        mockClaudeAPI.messages.create.mockResolvedValue({
          content: [{
            text: `This move addresses ${testCase.expectedTopics.join(', ')}.`,
          }],
        });

        const explanation = await aiCoach.explainMove(
          testCase.position,
          testCase.move,
          'intermediate'
        );

        // Calculate relevance based on topic coverage
        const relevanceScore = aiCoach.calculateRelevanceScore(
          explanation.content,
          testCase.expectedTopics
        );

        expect(relevanceScore).toBeGreaterThan(0.8);
        expect(explanation.relevanceScore).toBe(relevanceScore);
      }
    });

    // Property-based testing for explanation consistency
    test('should provide consistent explanations for similar positions', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...ChessTestFixtures.getSimilarPositions()),
          async (positionPair) => {
            mockClaudeAPI.messages.create.mockResolvedValue({
              content: [{ text: 'Consistent strategic explanation.' }],
            });

            const explanation1 = await aiCoach.explainPosition(
              positionPair.position1,
              'intermediate'
            );

            const explanation2 = await aiCoach.explainPosition(
              positionPair.position2,
              'intermediate'
            );

            // Similar positions should have similar strategic themes
            const similarity = aiCoach.calculateExplanationSimilarity(
              explanation1,
              explanation2
            );

            expect(similarity).toBeGreaterThan(0.6);
          }
        ),
        { numRuns: 10 }
      );
    });
  });

  describe('Error Handling and Fallbacks', () => {
    test('should handle API failures gracefully', async () => {
      mockClaudeAPI.messages.create.mockRejectedValue(new Error('API Error'));

      const explanation = await aiCoach.explainMove(
        'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
        'e4',
        'intermediate'
      );

      expect(explanation.fallbackUsed).toBe(true);
      expect(explanation.content).toContain('move analysis');
      expect(explanation.source).toBe('fallback');
    });

    test('should validate move legality before explanation', async () => {
      const result = await aiCoach.explainMove(
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        'e5', // Illegal move
        'intermediate'
      );

      expect(result.error).toBeDefined();
      expect(result.error.type).toBe('illegal_move');
      expect(result.explanation).toBeUndefined();
    });

    test('should handle malformed positions gracefully', async () => {
      const result = await aiCoach.explainPosition(
        'invalid-fen-string',
        'intermediate'
      );

      expect(result.error).toBeDefined();
      expect(result.error.type).toBe('invalid_position');
      expect(result.fallbackContent).toBeDefined();
    });
  });
});