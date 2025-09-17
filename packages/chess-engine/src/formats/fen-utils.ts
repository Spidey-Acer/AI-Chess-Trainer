import { Chess, Square, Color, PieceSymbol } from "chess.js";

export interface FENComponents {
  piecePlacement: string;
  activeColor: Color;
  castlingRights: string;
  enPassantTarget: Square | null;
  halfmoveClock: number;
  fullmoveNumber: number;
}

export interface BoardPosition {
  square: Square;
  piece: PieceSymbol;
  color: Color;
}

export interface CastlingRights {
  whiteKingside: boolean;
  whiteQueenside: boolean;
  blackKingside: boolean;
  blackQueenside: boolean;
}

export interface PositionAnalysis {
  materialBalance: {
    white: number;
    black: number;
    difference: number;
  };
  pieceCount: {
    white: Record<PieceSymbol, number>;
    black: Record<PieceSymbol, number>;
  };
  development: {
    whiteDeveloped: number;
    blackDeveloped: number;
  };
  kingSafety: {
    whiteKingSquare: Square;
    blackKingSquare: Square;
    whiteKingCastled: boolean;
    blackKingCastled: boolean;
  };
  centerControl: {
    whiteControlled: number;
    blackControlled: number;
  };
}

export class FENUtils {
  public static readonly STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  public static readonly EMPTY_BOARD_FEN = "8/8/8/8/8/8/8/8 w - - 0 1";

  private static readonly PIECE_VALUES = {
    p: 1, n: 3, b: 3, r: 5, q: 9, k: 0
  };

  private static readonly CENTER_SQUARES: Square[] = ["d4", "d5", "e4", "e5"];
  private static readonly EXTENDED_CENTER_SQUARES: Square[] = [
    "c3", "c4", "c5", "c6", "d3", "d4", "d5", "d6",
    "e3", "e4", "e5", "e6", "f3", "f4", "f5", "f6"
  ];

  /**
   * Parse FEN string into components
   */
  public static parseFEN(fen: string): FENComponents {
    const parts = fen.trim().split(/\\s+/);

    if (parts.length !== 6) {
      throw new Error(`Invalid FEN: expected 6 parts, got ${parts.length}`);
    }

    const [
      piecePlacement,
      activeColor,
      castlingRights,
      enPassantTarget,
      halfmoveClock,
      fullmoveNumber
    ] = parts;

    return {
      piecePlacement,
      activeColor: activeColor as Color,
      castlingRights,
      enPassantTarget: enPassantTarget === '-' ? null : enPassantTarget as Square,
      halfmoveClock: parseInt(halfmoveClock, 10),
      fullmoveNumber: parseInt(fullmoveNumber, 10)
    };
  }

  /**
   * Build FEN string from components
   */
  public static buildFEN(components: FENComponents): string {
    const {
      piecePlacement,
      activeColor,
      castlingRights,
      enPassantTarget,
      halfmoveClock,
      fullmoveNumber
    } = components;

    return [
      piecePlacement,
      activeColor,
      castlingRights,
      enPassantTarget || '-',
      halfmoveClock.toString(),
      fullmoveNumber.toString()
    ].join(' ');
  }

  /**
   * Validate FEN string format
   */
  public static validateFEN(fen: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      const components = this.parseFEN(fen);

      // Validate piece placement
      const ranks = components.piecePlacement.split('/');
      if (ranks.length !== 8) {
        errors.push('Piece placement must have exactly 8 ranks');
      }

      for (let i = 0; i < ranks.length; i++) {
        const rank = ranks[i];
        let fileCount = 0;

        for (const char of rank) {
          if (/[1-8]/.test(char)) {
            fileCount += parseInt(char, 10);
          } else if (/[rnbqkpRNBQKP]/.test(char)) {
            fileCount += 1;
          } else {
            errors.push(`Invalid character '${char}' in rank ${8 - i}`);
          }
        }

        if (fileCount !== 8) {
          errors.push(`Rank ${8 - i} has ${fileCount} files instead of 8`);
        }
      }

      // Validate active color
      if (!['w', 'b'].includes(components.activeColor)) {
        errors.push('Active color must be \\'w\\' or \\'b\\'');
      }

      // Validate castling rights
      if (!/^[KQkq]*$/.test(components.castlingRights) && components.castlingRights !== '-') {
        errors.push('Invalid castling rights format');
      }

      // Validate en passant target
      if (components.enPassantTarget && !/^[a-h][36]$/.test(components.enPassantTarget)) {
        errors.push('Invalid en passant target square');
      }

      // Validate move counters
      if (components.halfmoveClock < 0 || components.halfmoveClock > 50) {
        errors.push('Halfmove clock must be between 0 and 50');
      }

      if (components.fullmoveNumber < 1) {
        errors.push('Fullmove number must be at least 1');
      }

      // Test with chess.js
      try {
        const chess = new Chess(fen);
        if (!chess.isGameOver() && chess.fen() !== fen) {
          errors.push('FEN produces different position when loaded');
        }
      } catch (chessError) {
        errors.push(`Chess.js validation failed: ${chessError}`);
      }

    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Unknown parsing error');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Get all piece positions from FEN
   */
  public static getBoardPositions(fen: string): BoardPosition[] {
    const chess = new Chess(fen);
    const positions: BoardPosition[] = [];
    const board = chess.board();

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const piece = board[rank][file];
        if (piece) {
          const square = `${String.fromCharCode(97 + file)}${8 - rank}` as Square;
          positions.push({
            square,
            piece: piece.type,
            color: piece.color
          });
        }
      }
    }

    return positions;
  }

  /**
   * Get castling rights from FEN
   */
  public static getCastlingRights(fen: string): CastlingRights {
    const components = this.parseFEN(fen);
    const rights = components.castlingRights;

    return {
      whiteKingside: rights.includes('K'),
      whiteQueenside: rights.includes('Q'),
      blackKingside: rights.includes('k'),
      blackQueenside: rights.includes('q')
    };
  }

  /**
   * Analyze position from FEN
   */
  public static analyzePosition(fen: string): PositionAnalysis {
    const chess = new Chess(fen);
    const positions = this.getBoardPositions(fen);

    // Material count and balance
    const whiteMaterial = positions
      .filter(p => p.color === 'w')
      .reduce((sum, p) => sum + this.PIECE_VALUES[p.piece], 0);

    const blackMaterial = positions
      .filter(p => p.color === 'b')
      .reduce((sum, p) => sum + this.PIECE_VALUES[p.piece], 0);

    // Piece count
    const whitePieceCount: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
    const blackPieceCount: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };

    positions.forEach(pos => {
      if (pos.color === 'w') {
        whitePieceCount[pos.piece]++;
      } else {
        blackPieceCount[pos.piece]++;
      }
    });

    // Development analysis
    const whiteDeveloped = this.calculateDevelopment(positions, 'w');
    const blackDeveloped = this.calculateDevelopment(positions, 'b');

    // King positions
    const whiteKing = positions.find(p => p.piece === 'k' && p.color === 'w');
    const blackKing = positions.find(p => p.piece === 'k' && p.color === 'b');

    if (!whiteKing || !blackKing) {
      throw new Error('Both kings must be present on the board');
    }

    // King safety
    const whiteKingCastled = this.hasKingCastled(whiteKing.square, 'w');
    const blackKingCastled = this.hasKingCastled(blackKing.square, 'b');

    // Center control
    const whiteControlled = this.calculateCenterControl(chess, 'w');
    const blackControlled = this.calculateCenterControl(chess, 'b');

    return {
      materialBalance: {
        white: whiteMaterial,
        black: blackMaterial,
        difference: whiteMaterial - blackMaterial
      },
      pieceCount: {
        white: whitePieceCount,
        black: blackPieceCount
      },
      development: {
        whiteDeveloped,
        blackDeveloped
      },
      kingSafety: {
        whiteKingSquare: whiteKing.square,
        blackKingSquare: blackKing.square,
        whiteKingCastled,
        blackKingCastled
      },
      centerControl: {
        whiteControlled,
        blackControlled
      }
    };
  }

  /**
   * Create FEN for specific position setup
   */
  public static createCustomFEN(
    pieces: { square: Square; piece: PieceSymbol; color: Color }[],
    activeColor: Color = 'w',
    castlingRights = 'KQkq',
    enPassantTarget: Square | null = null,
    halfmoveClock = 0,
    fullmoveNumber = 1
  ): string {
    // Create empty 8x8 board
    const board: (string | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));

    // Place pieces
    pieces.forEach(({ square, piece, color }) => {
      const file = square.charCodeAt(0) - 97; // a-h to 0-7
      const rank = 8 - parseInt(square[1]); // 1-8 to 7-0
      const pieceChar = color === 'w' ? piece.toUpperCase() : piece.toLowerCase();
      board[rank][file] = pieceChar;
    });

    // Convert board to FEN notation
    const piecePlacement = board.map(rank => {
      let rankStr = '';
      let emptyCount = 0;

      rank.forEach(square => {
        if (square === null) {
          emptyCount++;
        } else {
          if (emptyCount > 0) {
            rankStr += emptyCount.toString();
            emptyCount = 0;
          }
          rankStr += square;
        }
      });

      if (emptyCount > 0) {
        rankStr += emptyCount.toString();
      }

      return rankStr;
    }).join('/');

    return this.buildFEN({
      piecePlacement,
      activeColor,
      castlingRights,
      enPassantTarget,
      halfmoveClock,
      fullmoveNumber
    });
  }

  /**
   * Get position after a series of moves
   */
  public static getPositionAfterMoves(startFen: string, moves: string[]): string {
    const chess = new Chess(startFen);

    for (const move of moves) {
      try {
        chess.move(move);
      } catch (error) {
        throw new Error(`Invalid move '${move}' in sequence`);
      }
    }

    return chess.fen();
  }

  /**
   * Compare two FEN positions
   */
  public static compareFEN(fen1: string, fen2: string): {
    identical: boolean;
    differences: string[];
  } {
    const differences: string[] = [];

    try {
      const comp1 = this.parseFEN(fen1);
      const comp2 = this.parseFEN(fen2);

      if (comp1.piecePlacement !== comp2.piecePlacement) {
        differences.push('Piece placement differs');
      }

      if (comp1.activeColor !== comp2.activeColor) {
        differences.push('Active color differs');
      }

      if (comp1.castlingRights !== comp2.castlingRights) {
        differences.push('Castling rights differ');
      }

      if (comp1.enPassantTarget !== comp2.enPassantTarget) {
        differences.push('En passant target differs');
      }

      if (comp1.halfmoveClock !== comp2.halfmoveClock) {
        differences.push('Halfmove clock differs');
      }

      if (comp1.fullmoveNumber !== comp2.fullmoveNumber) {
        differences.push('Fullmove number differs');
      }

    } catch (error) {
      differences.push('FEN parsing error');
    }

    return {
      identical: differences.length === 0,
      differences
    };
  }

  // Private helper methods

  private static calculateDevelopment(positions: BoardPosition[], color: Color): number {
    const startingSquares = color === 'w'
      ? ['b1', 'c1', 'd1', 'f1', 'g1'] // White starting squares for minor pieces and queen
      : ['b8', 'c8', 'd8', 'f8', 'g8']; // Black starting squares

    let developed = 0;
    const developablePieces = positions.filter(p =>
      p.color === color && ['n', 'b', 'q'].includes(p.piece)
    );

    developablePieces.forEach(piece => {
      if (!startingSquares.includes(piece.square)) {
        developed++;
      }
    });

    return developed;
  }

  private static hasKingCastled(kingSquare: Square, color: Color): boolean {
    const castledSquares = color === 'w' ? ['c1', 'g1'] : ['c8', 'g8'];
    return castledSquares.includes(kingSquare);
  }

  private static calculateCenterControl(chess: Chess, color: Color): number {
    let controlled = 0;

    this.CENTER_SQUARES.forEach(square => {
      if (chess.isAttacked(square, color)) {
        controlled++;
      }
    });

    return controlled;
  }

  /**
   * Get a random legal position for puzzles/training
   */
  public static generateRandomPosition(moveCount = 10): string {
    const chess = new Chess();

    for (let i = 0; i < moveCount; i++) {
      const moves = chess.moves();
      if (moves.length === 0) break;

      const randomMove = moves[Math.floor(Math.random() * moves.length)];
      chess.move(randomMove);
    }

    return chess.fen();
  }

  /**
   * Check if position is a known theoretical position
   */
  public static isTheoretical(fen: string): boolean {
    // This would integrate with opening databases
    // For now, simple check for early game positions
    const components = this.parseFEN(fen);
    return components.fullmoveNumber <= 15;
  }
}