import { describe, test, expect, beforeEach, vi } from 'vitest';
import { ChessEngineService } from '@chessmind/chess-engine';
import { ChessTestFixtures } from '../fixtures/chess-fixtures';
import fc from 'fast-check';

describe('ChessEngineService', () => {
  let engine: ChessEngineService;

  beforeEach(() => {
    engine = new ChessEngineService();
  });

  describe('Position Loading and Validation', () => {
    test('should load valid starting position', () => {
      const startingFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      expect(() => engine.loadPosition(startingFen)).not.toThrow();
      expect(engine.getCurrentPosition().fen).toBe(startingFen);
    });

    test('should reject invalid FEN strings', () => {
      const invalidFens = [
        'invalid-fen',
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', // Missing game state
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1', // Invalid turn
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP w KQkq - 0 1', // Missing rank
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNX w KQkq - 0 1', // Invalid piece
      ];

      invalidFens.forEach(fen => {
        expect(() => engine.loadPosition(fen)).toThrow();
      });
    });

    test('should validate FEN strings correctly', () => {
      expect(engine.validateFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(true);
      expect(engine.validateFen('invalid-fen')).toBe(false);
    });

    test('should handle complex positions from master games', async () => {
      const masterPositions = await ChessTestFixtures.getMasterGamePositions();

      masterPositions.forEach(position => {
        expect(position.fen).toBeValidFen();
        expect(() => engine.loadPosition(position.fen)).not.toThrow();

        const loadedPosition = engine.getCurrentPosition();
        expect(loadedPosition.fen).toBe(position.fen);
      });
    });
  });

  describe('Legal Move Generation', () => {
    test('should generate all legal moves from starting position', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
      const moves = engine.getLegalMoves();

      // Starting position should have 20 legal moves
      expect(moves).toHaveLength(20);

      // All pawn moves (16) + knight moves (4)
      const pawnMoves = moves.filter(move => move.piece === 'p');
      const knightMoves = moves.filter(move => move.piece === 'n');

      expect(pawnMoves).toHaveLength(16);
      expect(knightMoves).toHaveLength(4);
    });

    test('should generate piece-specific legal moves', () => {
      // Test knight moves from corner
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
      const knightMoves = engine.getLegalMoves('b1');

      expect(knightMoves).toHaveLength(2);
      expect(knightMoves.map(m => m.to)).toEqual(expect.arrayContaining(['a3', 'c3']));
    });

    test('should not generate moves that leave king in check', () => {
      // Position where moving a piece would expose the king
      const pinnedPieceFen = 'rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
      engine.loadPosition(pinnedPieceFen);

      const moves = engine.getLegalMoves();

      // Verify no illegal moves that would expose king
      moves.forEach(move => {
        engine.makeMove(move.san);
        expect(engine.getCurrentPosition()).not.toBeInCheck();
        engine.undoMove();
      });
    });

    test('should handle en passant correctly', () => {
      // Position with en passant opportunity
      const enPassantFen = 'rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3';
      engine.loadPosition(enPassantFen);

      const moves = engine.getLegalMoves();
      const enPassantMove = moves.find(move => move.flags.includes('e'));

      expect(enPassantMove).toBeDefined();
      expect(enPassantMove?.to).toBe('f6');
    });

    test('should handle castling rights correctly', () => {
      // Position where castling is possible
      const castlingFen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
      engine.loadPosition(castlingFen);

      const moves = engine.getLegalMoves();
      const castlingMoves = moves.filter(move => move.flags.includes('k') || move.flags.includes('q'));

      expect(castlingMoves).toHaveLength(2); // Kingside and queenside
    });

    // Property-based testing for move generation
    test('should always generate valid moves (property-based)', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...ChessTestFixtures.getRandomPositions(100)),
          (position) => {
            engine.loadPosition(position);
            const moves = engine.getLegalMoves();

            // All generated moves should be legal
            moves.forEach(move => {
              expect(() => engine.makeMove(move.san)).not.toThrow();
              engine.undoMove();
            });
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  describe('Move Execution and Validation', () => {
    test('should execute standard moves correctly', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      const result = engine.makeMove('e4');
      expect(result).toBeDefined();
      expect(result.san).toBe('e4');
      expect(result.from).toBe('e2');
      expect(result.to).toBe('e4');

      const position = engine.getCurrentPosition();
      expect(position.fen).toBe('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1');
    });

    test('should reject illegal moves', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      expect(() => engine.makeMove('e5')).toThrow(); // Pawn can't move two squares from starting rank to e5
      expect(() => engine.makeMove('Ke2')).toThrow(); // King can't move to e2 from starting position
      expect(() => engine.makeMove('invalid')).toThrow(); // Invalid move format
    });

    test('should handle pawn promotion correctly', () => {
      // Position with pawn about to promote
      const promotionFen = '8/P7/8/8/8/8/8/8 w - - 0 1';
      engine.loadPosition(promotionFen);

      const result = engine.makeMove('a8=Q');
      expect(result.promotion).toBe('q');

      const position = engine.getCurrentPosition();
      expect(position).toHavePieceAt('a8', 'Q');
    });

    test('should handle captures correctly', () => {
      const captureFen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2';
      engine.loadPosition(captureFen);

      const result = engine.makeMove('exd5');
      expect(result.captured).toBe('p');
      expect(result.flags).toContain('c');
    });

    test('should update game state correctly after moves', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      engine.makeMove('e4');
      let position = engine.getCurrentPosition();
      expect(position.turn).toBe('b');
      expect(position.fullmove).toBe(1);
      expect(position.halfmove).toBe(0);

      engine.makeMove('e5');
      position = engine.getCurrentPosition();
      expect(position.turn).toBe('w');
      expect(position.fullmove).toBe(2);
      expect(position.halfmove).toBe(0);
    });
  });

  describe('Check, Checkmate, and Stalemate Detection', () => {
    test('should detect check correctly', () => {
      const checkFen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
      engine.loadPosition(checkFen);

      const position = engine.getCurrentPosition();
      expect(position).toBeInCheck();
    });

    test('should detect checkmate correctly', () => {
      const checkmateFen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
      // This is actually a checkmate position (Fool's Mate variation)
      const foolsMateFen = 'rnbqkbnr/pppp1p1p/8/6p1/4P2Q/8/PPPP1PPP/RNB1KBNR b KQkq - 0 2';
      engine.loadPosition(foolsMateFen);

      const position = engine.getCurrentPosition();
      expect(position).toBeCheckmate();
      expect(engine.isGameOver()).toBe(true);
      expect(engine.getGameResult()).toBe('1-0');
    });

    test('should detect stalemate correctly', () => {
      const stalemateFen = '8/8/8/8/8/8/8/k6K b - - 0 1';
      engine.loadPosition(stalemateFen);

      const position = engine.getCurrentPosition();
      expect(position).toBeStalemate();
      expect(engine.isGameOver()).toBe(true);
      expect(engine.getGameResult()).toBe('1/2-1/2');
    });

    test('should detect insufficient material draws', () => {
      const insufficientMaterialFen = '8/8/8/8/8/8/8/k6K w - - 0 1';
      engine.loadPosition(insufficientMaterialFen);

      expect(engine.isInsufficientMaterial()).toBe(true);
      expect(engine.isGameOver()).toBe(true);
      expect(engine.getGameResult()).toBe('1/2-1/2');
    });

    test('should detect threefold repetition', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      // Repeat position three times
      engine.makeMove('Nf3');
      engine.makeMove('Nf6');
      engine.makeMove('Ng1');
      engine.makeMove('Ng8');

      engine.makeMove('Nf3');
      engine.makeMove('Nf6');
      engine.makeMove('Ng1');
      engine.makeMove('Ng8');

      expect(engine.isThreefoldRepetition()).toBe(true);
    });

    test('should detect fifty-move rule', () => {
      // This would require a long sequence, so we'll mock it
      const fiftyMoveFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 50 25';
      engine.loadPosition(fiftyMoveFen);

      expect(engine.isFiftyMoveRule()).toBe(true);
      expect(engine.isGameOver()).toBe(true);
      expect(engine.getGameResult()).toBe('1/2-1/2');
    });
  });

  describe('Position Analysis', () => {
    test('should provide position evaluation', async () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      const analysis = await engine.analyzePosition(10);
      expect(analysis).toBeValidAnalysis();
      expect(typeof analysis.evaluation).toBe('number');
      expect(analysis.depth).toBeGreaterThan(0);
    });

    test('should suggest best moves', async () => {
      engine.loadPosition('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4');

      const analysis = await engine.analyzePosition(10);
      expect(analysis.bestMove).toBeDefined();
      expect(analysis.bestMove).toMatch(/^[a-h][1-8][a-h][1-8][qrbn]?$/);
    });

    test('should calculate material balance correctly', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
      expect(engine.getMaterialBalance()).toBe(0);

      // Position with material imbalance
      engine.loadPosition('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2');
      expect(engine.getMaterialBalance()).toBe(0); // Still equal after pawn moves
    });

    test('should identify tactical patterns', async () => {
      // Fork position
      const forkFen = '8/8/8/8/3N4/8/2k5/K7 w - - 0 1';
      engine.loadPosition(forkFen);

      const tactics = await engine.findTactics();
      expect(tactics.some(tactic => tactic.type === 'fork')).toBe(true);
    });

    test('should evaluate opening principles', () => {
      // Good opening development
      const developedFen = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
      engine.loadPosition(developedFen);

      const evaluation = engine.evaluateOpeningPrinciples();
      expect(evaluation.development.white).toBeGreaterThan(0);
      expect(evaluation.development.black).toBeGreaterThan(0);
      expect(evaluation.centerControl).toBeDefined();
      expect(evaluation.kingSafety).toBeDefined();
    });
  });

  describe('Move History and Undo', () => {
    test('should maintain move history', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      engine.makeMove('e4');
      engine.makeMove('e5');
      engine.makeMove('Nf3');

      const history = engine.getMoveHistory();
      expect(history).toHaveLength(3);
      expect(history[0].san).toBe('e4');
      expect(history[1].san).toBe('e5');
      expect(history[2].san).toBe('Nf3');
    });

    test('should undo moves correctly', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
      const originalFen = engine.getCurrentPosition().fen;

      engine.makeMove('e4');
      engine.makeMove('e5');

      expect(engine.getCurrentPosition().fen).not.toBe(originalFen);

      engine.undoMove();
      engine.undoMove();

      expect(engine.getCurrentPosition().fen).toBe(originalFen);
    });

    test('should handle undo with complex moves', () => {
      // Test undo with castling
      const castlingFen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
      engine.loadPosition(castlingFen);

      engine.makeMove('O-O');
      const afterCastling = engine.getCurrentPosition().fen;

      engine.undoMove();
      expect(engine.getCurrentPosition().fen).toBe(castlingFen);

      // Test redo functionality if available
      if (engine.canRedo()) {
        engine.redoMove();
        expect(engine.getCurrentPosition().fen).toBe(afterCastling);
      }
    });
  });

  describe('PGN Import/Export', () => {
    test('should export game to PGN', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      engine.makeMove('e4');
      engine.makeMove('e5');
      engine.makeMove('Nf3');
      engine.makeMove('Nc6');

      const pgn = engine.toPgn();
      expect(pgn).toBeValidPgn();
      expect(pgn).toContain('1. e4 e5');
      expect(pgn).toContain('2. Nf3 Nc6');
    });

    test('should import game from PGN', () => {
      const pgn = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5';

      engine.loadPgn(pgn);
      const history = engine.getMoveHistory();

      expect(history).toHaveLength(6);
      expect(history[0].san).toBe('e4');
      expect(history[5].san).toBe('Bc5');
    });

    test('should handle PGN with comments and variations', () => {
      const complexPgn = `
        [Event "Test Game"]
        [Site "Test"]
        [Date "2024.01.01"]
        [White "Player 1"]
        [Black "Player 2"]

        1. e4 {A good opening move} e5
        2. Nf3 Nc6
        3. Bc4 {The Italian Game} Bc5
      `;

      expect(() => engine.loadPgn(complexPgn)).not.toThrow();
      expect(engine.getGameMetadata().event).toBe('Test Game');
    });
  });

  describe('Performance Benchmarks', () => {
    test('should generate moves quickly', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      const start = performance.now();
      for (let i = 0; i < 1000; i++) {
        engine.getLegalMoves();
      }
      const end = performance.now();

      // Should generate 1000 move lists in under 100ms
      expect(end - start).toBeLessThan(100);
    });

    test('should validate moves efficiently', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      const start = performance.now();
      for (let i = 0; i < 1000; i++) {
        engine.isLegalMove('e4');
        engine.isLegalMove('e5'); // illegal from starting position
      }
      const end = performance.now();

      // Should validate 2000 moves in under 50ms
      expect(end - start).toBeLessThan(50);
    });

    test('should handle memory efficiently in long games', () => {
      engine.loadPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

      // Simulate a long game (100 moves)
      const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'];

      for (let i = 0; i < 50; i++) {
        moves.forEach(move => {
          try {
            engine.makeMove(move);
          } catch {
            // Some moves might not be legal after position changes
          }
        });

        // Undo periodically to test memory management
        if (i % 10 === 0) {
          for (let j = 0; j < 10; j++) {
            try {
              engine.undoMove();
            } catch {
              break;
            }
          }
        }
      }

      // Memory usage should remain reasonable
      const memoryUsage = process.memoryUsage();
      expect(memoryUsage.heapUsed).toBeLessThan(100 * 1024 * 1024); // Less than 100MB
    });
  });
});