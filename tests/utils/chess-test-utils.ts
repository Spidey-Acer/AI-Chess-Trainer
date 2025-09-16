import { Chess } from 'chess.js'
import type { Square, Move, PieceSymbol, Color } from 'chess.js'

/**
 * Chess-specific test utilities for consistent testing across the platform
 */

// Sample chess positions for testing
export const CHESS_POSITIONS = {
  STARTING: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  SCHOLAR_MATE: 'rnbqkb1r/pppp1ppp/5n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 4 4',
  ENDGAME_KQ_VS_K: '8/8/8/8/8/8/3k4/3K1Q2 w - - 0 1',
  TACTICAL_PUZZLE: 'r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
  CASTLING_AVAILABLE: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1',
} as const

// Common tactical patterns for testing
export const TACTICAL_PATTERNS = {
  FORK: {
    fen: 'rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    description: 'Knight fork pattern',
    solution: ['Nd5'],
  },
  PIN: {
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    description: 'Pin pattern',
    solution: ['Bb5+'],
  },
  SKEWER: {
    fen: '1k1r4/ppp5/8/8/8/8/8/R3K3 w - - 0 1',
    description: 'Skewer pattern',
    solution: ['Ra8+'],
  },
} as const

// Test game sequences
export const TEST_GAMES = {
  SCHOLARS_MATE: [
    'e4', 'e5',
    'Bc4', 'Nc6',
    'Qh5', 'Nf6',
    'Qxf7#'
  ],
  FOOLS_MATE: [
    'f3', 'e5',
    'g4', 'Qh4#'
  ],
  ITALIAN_GAME_OPENING: [
    'e4', 'e5',
    'Nf3', 'Nc6',
    'Bc4', 'Bc5'
  ],
} as const

/**
 * Creates a chess instance with a specific position
 */
export function createChessPosition(fen: string = CHESS_POSITIONS.STARTING): Chess {
  const chess = new Chess()
  chess.load(fen)
  return chess
}

/**
 * Plays a sequence of moves and returns the resulting position
 */
export function playMoveSequence(moves: string[], startingFen?: string): Chess {
  const chess = createChessPosition(startingFen)

  for (const move of moves) {
    const result = chess.move(move)
    if (!result) {
      throw new Error(`Invalid move: ${move} in position ${chess.fen()}`)
    }
  }

  return chess
}

/**
 * Validates if a move is legal in a given position
 */
export function isLegalMove(fen: string, move: string): boolean {
  const chess = createChessPosition(fen)
  return chess.move(move) !== null
}

/**
 * Gets all legal moves for a position
 */
export function getLegalMoves(fen: string): Move[] {
  const chess = createChessPosition(fen)
  return chess.moves({ verbose: true })
}

/**
 * Checks if a position has specific pieces
 */
export function haspieces(fen: string, pieces: { square: Square; piece: PieceSymbol; color: Color }[]): boolean {
  const chess = createChessPosition(fen)

  return pieces.every(({ square, piece, color }) => {
    const pieceOnSquare = chess.get(square)
    return pieceOnSquare && pieceOnSquare.type === piece && pieceOnSquare.color === color
  })
}

/**
 * Counts material for a position
 */
export function getMaterialCount(fen: string): { white: number; black: number } {
  const chess = createChessPosition(fen)
  const board = chess.board()

  const pieceValues = {
    p: 1, n: 3, b: 3, r: 5, q: 9, k: 0
  }

  let whiteMaterial = 0
  let blackMaterial = 0

  board.forEach(row => {
    row.forEach(square => {
      if (square) {
        const value = pieceValues[square.type]
        if (square.color === 'w') {
          whiteMaterial += value
        } else {
          blackMaterial += value
        }
      }
    })
  })

  return { white: whiteMaterial, black: blackMaterial }
}

/**
 * Checks if a position is checkmate
 */
export function isCheckmate(fen: string): boolean {
  const chess = createChessPosition(fen)
  return chess.isCheckmate()
}

/**
 * Checks if a position is stalemate
 */
export function isStalemate(fen: string): boolean {
  const chess = createChessPosition(fen)
  return chess.isStalemate()
}

/**
 * Checks if a position is check
 */
export function isCheck(fen: string): boolean {
  const chess = createChessPosition(fen)
  return chess.inCheck()
}

/**
 * Gets the square a piece is attacking
 */
export function getAttackedSquares(fen: string, color: Color): Square[] {
  const chess = createChessPosition(fen)
  const squares: Square[] = []

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  const ranks = ['1', '2', '3', '4', '5', '6', '7', '8']

  files.forEach(file => {
    ranks.forEach(rank => {
      const square = (file + rank) as Square
      if (chess.isAttacked(square, color)) {
        squares.push(square)
      }
    })
  })

  return squares
}

/**
 * Generates a random legal move from a position
 */
export function getRandomLegalMove(fen: string): Move | null {
  const chess = createChessPosition(fen)
  const moves = chess.moves({ verbose: true })

  if (moves.length === 0) return null

  const randomIndex = Math.floor(Math.random() * moves.length)
  return moves[randomIndex]
}

/**
 * Creates a test game with specific characteristics
 */
export function createTestGame(moves: string[], metadata?: {
  white?: string
  black?: string
  result?: string
  event?: string
  date?: string
}): { chess: Chess; pgn: string } {
  const chess = new Chess()

  // Set headers if provided
  if (metadata) {
    if (metadata.white) chess.header('White', metadata.white)
    if (metadata.black) chess.header('Black', metadata.black)
    if (metadata.result) chess.header('Result', metadata.result)
    if (metadata.event) chess.header('Event', metadata.event)
    if (metadata.date) chess.header('Date', metadata.date)
  }

  // Play moves
  moves.forEach(move => {
    chess.move(move)
  })

  return {
    chess,
    pgn: chess.pgn()
  }
}

/**
 * Mock Stockfish analysis result
 */
export function createMockAnalysis(fen: string, depth: number = 15) {
  return {
    fen,
    depth,
    evaluation: Math.random() * 2 - 1, // Random evaluation between -1 and 1
    bestMove: getRandomLegalMove(fen)?.san || 'N/A',
    pv: ['e4', 'e5', 'Nf3'], // Principal variation
    nodes: Math.floor(Math.random() * 1000000),
    time: Math.floor(Math.random() * 5000),
    mate: null,
  }
}