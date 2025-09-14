// PGN (Portable Game Notation) import/export utilities
import { Chess } from 'chess.js';

export interface PGNHeaders {
  Event?: string;
  Site?: string;
  Date?: string;
  Round?: string;
  White?: string;
  Black?: string;
  Result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  WhiteElo?: string;
  BlackElo?: string;
  TimeControl?: string;
  ECO?: string;
  Opening?: string;
  Variation?: string;
  Termination?: string;
  [key: string]: string | undefined;
}

export interface PGNGame {
  headers: PGNHeaders;
  moves: string[];
  pgn: string;
  fen?: string; // Starting position if not standard
}

export class PGNManager {
  // Parse a single PGN game
  static parseGame(pgnString: string): PGNGame | null {
    try {
      const chess = new Chess();
      const success = chess.loadPgn(pgnString);

      if (!success) {
        throw new Error('Invalid PGN');
      }

      const headers = this.parseHeaders(pgnString);
      const moves = chess.history();

      return {
        headers,
        moves,
        pgn: pgnString.trim(),
        fen: headers.FEN || undefined,
      };
    } catch (error) {
      console.error('Failed to parse PGN:', error);
      return null;
    }
  }

  // Parse multiple PGN games from a string
  static parseMultipleGames(pgnString: string): PGNGame[] {
    const games: PGNGame[] = [];
    const gameStrings = this.splitPGNGames(pgnString);

    for (const gameString of gameStrings) {
      const game = this.parseGame(gameString);
      if (game) {
        games.push(game);
      }
    }

    return games;
  }

  // Create PGN from game data
  static createPGN(
    moves: string[],
    headers: PGNHeaders = {},
    startingFen?: string
  ): string {
    const chess = new Chess(startingFen);

    // Set default headers
    const defaultHeaders: PGNHeaders = {
      Event: '?',
      Site: '?',
      Date: new Date().toISOString().split('T')[0].replace(/-/g, '.'),
      Round: '?',
      White: '?',
      Black: '?',
      Result: '*',
      ...headers,
    };

    // Add FEN header if non-standard position
    if (startingFen && startingFen !== chess.DEFAULT_POSITION) {
      defaultHeaders.FEN = startingFen;
      defaultHeaders.SetUp = '1';
    }

    // Build header string
    let pgn = '';
    for (const [key, value] of Object.entries(defaultHeaders)) {
      if (value !== undefined) {
        pgn += `[${key} "${value}"]\n`;
      }
    }
    pgn += '\n';

    // Add moves
    try {
      for (const move of moves) {
        chess.move(move);
      }
      pgn += chess.pgn({ maxWidth: 80, newline: '\n' });
    } catch (error) {
      console.error('Failed to create PGN from moves:', error);
      return pgn + moves.join(' ');
    }

    return pgn;
  }

  // Export game with metadata
  static exportGame(
    chess: Chess,
    headers: Partial<PGNHeaders> = {}
  ): string {
    const gameHeaders: PGNHeaders = {
      Event: 'ChessMind AI Training',
      Site: 'ChessMind.ai',
      Date: new Date().toISOString().split('T')[0].replace(/-/g, '.'),
      Round: '?',
      White: 'Player',
      Black: 'Computer',
      ...headers,
    };

    // Determine result
    if (chess.isCheckmate()) {
      gameHeaders.Result = chess.turn() === 'w' ? '0-1' : '1-0';
    } else if (chess.isDraw()) {
      gameHeaders.Result = '1/2-1/2';
    } else {
      gameHeaders.Result = '*';
    }

    // Set termination reason
    if (chess.isCheckmate()) {
      gameHeaders.Termination = 'Checkmate';
    } else if (chess.isStalemate()) {
      gameHeaders.Termination = 'Stalemate';
    } else if (chess.isThreefoldRepetition()) {
      gameHeaders.Termination = 'Threefold repetition';
    } else if (chess.isInsufficientMaterial()) {
      gameHeaders.Termination = 'Insufficient material';
    }

    // Build PGN string
    let pgn = '';
    for (const [key, value] of Object.entries(gameHeaders)) {
      if (value !== undefined) {
        pgn += `[${key} "${value}"]\n`;
      }
    }
    pgn += '\n';
    pgn += chess.pgn({ maxWidth: 80, newline: '\n' });

    return pgn;
  }

  // Validate PGN format
  static validatePGN(pgnString: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    try {
      const chess = new Chess();
      const success = chess.loadPgn(pgnString);

      if (!success) {
        errors.push('Invalid PGN format or illegal moves');
      }

      // Check for required headers
      const headers = this.parseHeaders(pgnString);
      const requiredHeaders = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];

      for (const header of requiredHeaders) {
        if (!headers[header]) {
          errors.push(`Missing required header: ${header}`);
        }
      }

      // Validate result format
      if (headers.Result && !['1-0', '0-1', '1/2-1/2', '*'].includes(headers.Result)) {
        errors.push('Invalid result format');
      }

      // Validate date format
      if (headers.Date && !/^\d{4}\.\d{2}\.\d{2}$/.test(headers.Date)) {
        errors.push('Invalid date format (should be YYYY.MM.DD)');
      }

    } catch (error) {
      errors.push(`Parse error: ${error.message}`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  // Extract opening information
  static getOpeningInfo(pgnString: string): {
    eco?: string;
    opening?: string;
    variation?: string;
  } {
    const headers = this.parseHeaders(pgnString);

    return {
      eco: headers.ECO,
      opening: headers.Opening,
      variation: headers.Variation,
    };
  }

  // Get game statistics
  static getGameStats(pgnString: string): {
    totalMoves: number;
    gameLength: number; // in plies
    averageMoveTime?: number;
    openingLength: number;
  } | null {
    try {
      const chess = new Chess();
      chess.loadPgn(pgnString);

      const history = chess.history();
      const totalMoves = Math.ceil(history.length / 2);
      const gameLength = history.length;

      // Estimate opening length (first 10-20 moves typically)
      const openingLength = Math.min(20, gameLength);

      return {
        totalMoves,
        gameLength,
        openingLength,
      };
    } catch (error) {
      console.error('Failed to get game stats:', error);
      return null;
    }
  }

  // Convert PGN to FEN positions
  static pgnToPositions(pgnString: string): string[] {
    try {
      const chess = new Chess();
      const positions: string[] = [chess.fen()]; // Starting position

      chess.loadPgn(pgnString);
      chess.reset();

      // Parse and replay moves to get all positions
      const moves = this.extractMoves(pgnString);
      for (const move of moves) {
        chess.move(move);
        positions.push(chess.fen());
      }

      return positions;
    } catch (error) {
      console.error('Failed to convert PGN to positions:', error);
      return [];
    }
  }

  // Private helper methods
  private static parseHeaders(pgnString: string): PGNHeaders {
    const headers: PGNHeaders = {};
    const headerRegex = /\[(\w+)\s+"([^"]*)"\]/g;
    let match;

    while ((match = headerRegex.exec(pgnString)) !== null) {
      headers[match[1]] = match[2];
    }

    return headers;
  }

  private static splitPGNGames(pgnString: string): string[] {
    const games: string[] = [];
    const lines = pgnString.split('\n');
    let currentGame: string[] = [];
    let inGame = false;

    for (const line of lines) {
      const trimmedLine = line.trim();

      if (trimmedLine.startsWith('[')) {
        if (inGame && currentGame.length > 0) {
          // Start of new game, save current
          games.push(currentGame.join('\n').trim());
          currentGame = [];
        }
        inGame = true;
      }

      if (inGame) {
        currentGame.push(line);
      }
    }

    // Add the last game
    if (currentGame.length > 0) {
      games.push(currentGame.join('\n').trim());
    }

    return games.filter(game => game.length > 0);
  }

  private static extractMoves(pgnString: string): string[] {
    try {
      const chess = new Chess();
      chess.loadPgn(pgnString);
      return chess.history();
    } catch (error) {
      // Fallback: manual parsing
      const moveRegex = /\d+\.\s*([NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQ])?[+#]?)\s*(?:([NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQ])?[+#]?)|(?:O-O(?:-O)?[+#]?))?/g;
      const moves: string[] = [];
      let match;

      while ((match = moveRegex.exec(pgnString)) !== null) {
        if (match[1]) moves.push(match[1]);
        if (match[2]) moves.push(match[2]);
      }

      return moves;
    }
  }
}

// Utility functions
export function downloadPGN(pgn: string, filename = 'game.pgn'): void {
  const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function readPGNFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        resolve(e.target.result as string);
      } else {
        reject(new Error('Failed to read file'));
      }
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsText(file);
  });
}

export function formatPGNForDisplay(pgn: string, maxWidth = 80): string {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
    return chess.pgn({ maxWidth, newline: '\n' });
  } catch (error) {
    return pgn; // Return original if formatting fails
  }
}

// PGN templates for different game types
export const PGN_TEMPLATES = {
  training: {
    Event: 'Training Session',
    Site: 'ChessMind AI',
    White: 'Student',
    Black: 'AI Coach',
  },
  analysis: {
    Event: 'Game Analysis',
    Site: 'ChessMind AI',
    White: 'Player 1',
    Black: 'Player 2',
  },
  puzzle: {
    Event: 'Tactical Puzzle',
    Site: 'ChessMind AI',
    White: 'White',
    Black: 'Black',
  },
} as const;