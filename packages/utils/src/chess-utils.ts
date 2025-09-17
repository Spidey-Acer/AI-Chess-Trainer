import { ChessSquare, ChessColor, ChessPiece } from "./types";
import { CHESS_CONSTANTS } from "./constants";

/**
 * Convert square notation to coordinates
 */
export function squareToCoords(square: ChessSquare): { file: number; rank: number } {
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rank = parseInt(square[1]) - 1;
  return { file, rank };
}

/**
 * Convert coordinates to square notation
 */
export function coordsToSquare(file: number, rank: number): ChessSquare {
  const fileChar = String.fromCharCode("a".charCodeAt(0) + file);
  const rankChar = (rank + 1).toString();
  return `${fileChar}${rankChar}` as ChessSquare;
}

/**
 * Get square color (light or dark)
 */
export function getSquareColor(square: ChessSquare): "light" | "dark" {
  const { file, rank } = squareToCoords(square);
  return (file + rank) % 2 === 0 ? "dark" : "light";
}

/**
 * Check if a piece is of a specific color
 */
export function isPieceColor(piece: string, color: ChessColor): boolean {
  return color === "w" ? piece === piece.toUpperCase() : piece === piece.toLowerCase();
}

/**
 * Get piece value for material calculation
 */
export function getPieceValue(piece: ChessPiece): number {
  return CHESS_CONSTANTS.PIECE_VALUES[piece.toLowerCase() as keyof typeof CHESS_CONSTANTS.PIECE_VALUES];
}

/**
 * Calculate material balance from a position
 */
export function calculateMaterial(pieces: Record<ChessSquare, string>): {
  white: number;
  black: number;
  balance: number;
} {
  let white = 0;
  let black = 0;
  
  Object.values(pieces).forEach((piece) => {
    const value = getPieceValue(piece.toLowerCase() as ChessPiece);
    if (isPieceColor(piece, "w")) {
      white += value;
    } else {
      black += value;
    }
  });
  
  return {
    white,
    black,
    balance: white - black,
  };
}

/**
 * Convert evaluation from centipawns to a readable format
 */
export function formatEvaluation(centipawns: number): string {
  if (Math.abs(centipawns) > 1000) {
    const mate = Math.ceil((Math.abs(centipawns) - 1000) / 100);
    return centipawns > 0 ? `+M${mate}` : `-M${mate}`;
  }
  
  const pawns = centipawns / 100;
  return pawns > 0 ? `+${pawns.toFixed(2)}` : pawns.toFixed(2);
}

/**
 * Parse PGN header tags
 */
export function parsePGNHeaders(pgn: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const headerRegex = /\[([^\]]+)\s+"([^"]+)"\]/g;
  let match;
  
  while ((match = headerRegex.exec(pgn)) !== null) {
    headers[match[1]] = match[2];
  }
  
  return headers;
}

/**
 * Generate a random chess position for puzzles
 */
export function generateRandomSquare(): ChessSquare {
  const files = CHESS_CONSTANTS.FILES;
  const ranks = CHESS_CONSTANTS.RANKS;
  const randomFile = files[Math.floor(Math.random() * files.length)];
  const randomRank = ranks[Math.floor(Math.random() * ranks.length)];
  return `${randomFile}${randomRank}` as ChessSquare;
}