import { expect } from 'vitest';
import { Chess } from 'chess.js';

// Extend Vitest's expect with chess-specific matchers
interface ChessMatchers<R = unknown> {
  toBeValidFen(): R;
  toBeValidMove(from: string, to: string): R;
  toBeInCheck(): R;
  toBeCheckmate(): R;
  toBeStalemate(): R;
  toHaveLegalMoves(): R;
  toBeValidPgn(): R;
  toHaveCorrectMoveCount(expectedCount: number): R;
  toBeValidSquare(): R;
  toBeValidPiece(): R;
  toHavePieceAt(square: string, piece: string): R;
  toBeValidRating(min?: number, max?: number): R;
  toBeValidAnalysis(): R;
  toBeValidPosition(): R;
}

declare module 'vitest' {
  interface Assertion<T = any> extends ChessMatchers<T> {}
  interface AsymmetricMatchersContaining extends ChessMatchers {}
}

// FEN validation matcher
expect.extend({
  toBeValidFen(received: string) {
    const chess = new Chess();

    try {
      chess.load(received);
      return {
        message: () => `Expected ${received} not to be a valid FEN`,
        pass: true,
      };
    } catch (error) {
      return {
        message: () => `Expected ${received} to be a valid FEN, but got error: ${error.message}`,
        pass: false,
      };
    }
  },
});

// Chess move validation matcher
expect.extend({
  toBeValidMove(received: any, from: string, to: string) {
    const chess = new Chess();

    if (received.fen) {
      try {
        chess.load(received.fen);
      } catch (error) {
        return {
          message: () => `Invalid FEN in position: ${error.message}`,
          pass: false,
        };
      }
    }

    try {
      const move = chess.move({ from, to });
      return {
        message: () => `Expected move ${from}-${to} not to be valid in position`,
        pass: !!move,
      };
    } catch (error) {
      return {
        message: () => `Expected move ${from}-${to} to be valid, but got: ${error.message}`,
        pass: false,
      };
    }
  },
});

// Check detection matcher
expect.extend({
  toBeInCheck(received: string | any) {
    const chess = new Chess();
    const fen = typeof received === 'string' ? received : received.fen;

    try {
      chess.load(fen);
      const inCheck = chess.inCheck();

      return {
        message: () => `Expected position ${inCheck ? 'not ' : ''}to be in check`,
        pass: inCheck,
      };
    } catch (error) {
      return {
        message: () => `Error checking position: ${error.message}`,
        pass: false,
      };
    }
  },
});

// Checkmate detection matcher
expect.extend({
  toBeCheckmate(received: string | any) {
    const chess = new Chess();
    const fen = typeof received === 'string' ? received : received.fen;

    try {
      chess.load(fen);
      const isCheckmate = chess.isCheckmate();

      return {
        message: () => `Expected position ${isCheckmate ? 'not ' : ''}to be checkmate`,
        pass: isCheckmate,
      };
    } catch (error) {
      return {
        message: () => `Error checking for checkmate: ${error.message}`,
        pass: false,
      };
    }
  },
});

// Stalemate detection matcher
expect.extend({
  toBeStalemate(received: string | any) {
    const chess = new Chess();
    const fen = typeof received === 'string' ? received : received.fen;

    try {
      chess.load(fen);
      const isStalemate = chess.isStalemate();

      return {
        message: () => `Expected position ${isStalemate ? 'not ' : ''}to be stalemate`,
        pass: isStalemate,
      };
    } catch (error) {
      return {
        message: () => `Error checking for stalemate: ${error.message}`,
        pass: false,
      };
    }
  },
});

// Legal moves matcher
expect.extend({
  toHaveLegalMoves(received: string | any) {
    const chess = new Chess();
    const fen = typeof received === 'string' ? received : received.fen;

    try {
      chess.load(fen);
      const moves = chess.moves();

      return {
        message: () => `Expected position to have legal moves, but found ${moves.length}`,
        pass: moves.length > 0,
      };
    } catch (error) {
      return {
        message: () => `Error getting legal moves: ${error.message}`,
        pass: false,
      };
    }
  },
});

// PGN validation matcher
expect.extend({
  toBeValidPgn(received: string) {
    const chess = new Chess();

    try {
      chess.loadPgn(received);
      return {
        message: () => `Expected PGN not to be valid`,
        pass: true,
      };
    } catch (error) {
      return {
        message: () => `Expected valid PGN, but got error: ${error.message}`,
        pass: false,
      };
    }
  },
});

// Move count matcher
expect.extend({
  toHaveCorrectMoveCount(received: any, expectedCount: number) {
    const actualCount = received.moves ? received.moves.length : received.length;

    return {
      message: () => `Expected ${expectedCount} moves, but got ${actualCount}`,
      pass: actualCount === expectedCount,
    };
  },
});

// Square validation matcher
expect.extend({
  toBeValidSquare(received: string) {
    const squareRegex = /^[a-h][1-8]$/;
    const isValid = squareRegex.test(received);

    return {
      message: () => `Expected ${received} ${isValid ? 'not ' : ''}to be a valid chess square`,
      pass: isValid,
    };
  },
});

// Piece validation matcher
expect.extend({
  toBeValidPiece(received: string) {
    const pieceRegex = /^[pnbrqkPNBRQK]$/;
    const isValid = pieceRegex.test(received);

    return {
      message: () => `Expected ${received} ${isValid ? 'not ' : ''}to be a valid chess piece`,
      pass: isValid,
    };
  },
});

// Piece at square matcher
expect.extend({
  toHavePieceAt(received: string | any, square: string, expectedPiece: string) {
    const chess = new Chess();
    const fen = typeof received === 'string' ? received : received.fen;

    try {
      chess.load(fen);
      const piece = chess.get(square as any);
      const actualPiece = piece ? piece.type + (piece.color === 'w' ? '' : piece.type.toLowerCase()) : null;

      return {
        message: () => `Expected piece ${expectedPiece} at ${square}, but found ${actualPiece}`,
        pass: actualPiece === expectedPiece,
      };
    } catch (error) {
      return {
        message: () => `Error checking piece at square: ${error.message}`,
        pass: false,
      };
    }
  },
});

// Rating validation matcher
expect.extend({
  toBeValidRating(received: number, min = 0, max = 4000) {
    const isValid = typeof received === 'number' &&
                   received >= min &&
                   received <= max &&
                   !isNaN(received);

    return {
      message: () => `Expected ${received} to be a valid rating between ${min} and ${max}`,
      pass: isValid,
    };
  },
});

// Chess analysis validation matcher
expect.extend({
  toBeValidAnalysis(received: any) {
    const requiredFields = ['evaluation', 'bestMove', 'depth', 'pv'];
    const hasRequiredFields = requiredFields.every(field => field in received);

    if (!hasRequiredFields) {
      return {
        message: () => `Analysis missing required fields: ${requiredFields.filter(f => !(f in received)).join(', ')}`,
        pass: false,
      };
    }

    // Validate evaluation
    const evalValid = typeof received.evaluation === 'number' ||
                     (received.evaluation && typeof received.evaluation.value === 'number');

    // Validate best move format
    const moveValid = !received.bestMove || /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(received.bestMove);

    // Validate depth
    const depthValid = typeof received.depth === 'number' && received.depth > 0;

    // Validate principal variation
    const pvValid = Array.isArray(received.pv);

    const isValid = evalValid && moveValid && depthValid && pvValid;

    return {
      message: () => {
        const errors = [];
        if (!evalValid) errors.push('invalid evaluation');
        if (!moveValid) errors.push('invalid best move');
        if (!depthValid) errors.push('invalid depth');
        if (!pvValid) errors.push('invalid principal variation');
        return `Analysis validation failed: ${errors.join(', ')}`;
      },
      pass: isValid,
    };
  },
});

// Position validation matcher
expect.extend({
  toBeValidPosition(received: any) {
    const requiredFields = ['fen', 'turn', 'castling', 'enPassant', 'halfmove', 'fullmove'];

    // Check required fields
    const hasRequiredFields = requiredFields.every(field => field in received);
    if (!hasRequiredFields) {
      return {
        message: () => `Position missing required fields: ${requiredFields.filter(f => !(f in received)).join(', ')}`,
        pass: false,
      };
    }

    // Validate FEN
    const chess = new Chess();
    let fenValid = true;
    try {
      chess.load(received.fen);
    } catch {
      fenValid = false;
    }

    // Validate turn
    const turnValid = ['w', 'b'].includes(received.turn);

    // Validate castling
    const castlingValid = typeof received.castling === 'object' &&
                         typeof received.castling.whiteKingside === 'boolean' &&
                         typeof received.castling.whiteQueenside === 'boolean' &&
                         typeof received.castling.blackKingside === 'boolean' &&
                         typeof received.castling.blackQueenside === 'boolean';

    // Validate move counts
    const moveCountsValid = typeof received.halfmove === 'number' &&
                           typeof received.fullmove === 'number' &&
                           received.halfmove >= 0 &&
                           received.fullmove >= 1;

    const isValid = fenValid && turnValid && castlingValid && moveCountsValid;

    return {
      message: () => {
        const errors = [];
        if (!fenValid) errors.push('invalid FEN');
        if (!turnValid) errors.push('invalid turn');
        if (!castlingValid) errors.push('invalid castling rights');
        if (!moveCountsValid) errors.push('invalid move counts');
        return `Position validation failed: ${errors.join(', ')}`;
      },
      pass: isValid,
    };
  },
});

export {};