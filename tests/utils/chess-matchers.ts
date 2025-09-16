import { expect } from 'vitest'
import { Chess } from 'chess.js'
import type { Square, Move, Color } from 'chess.js'

/**
 * Custom chess matchers for Vitest testing
 */

interface ChessMatchers<R = unknown> {
  toBeValidFen(): R
  toBeInCheck(): R
  toBeCheckmate(): R
  toBeStalemate(): R
  toHaveLegalMove(move: string): R
  toHavePieceOn(square: Square, piece: string): R
  toHaveMaterialAdvantage(color: Color): R
  toBeValidPgn(): R
  toHaveMoveCount(count: number): R
  toBeDrawByRepetition(): R
  toBeDrawByInsufficientMaterial(): R
}

declare module 'vitest' {
  interface Assertion<T = any> extends ChessMatchers<T> {}
  interface AsymmetricMatchersContaining extends ChessMatchers {}
}

/**
 * Validates if a string is a valid FEN
 */
function toBeValidFen(received: string) {
  try {
    const chess = new Chess()
    const isValid = chess.load(received)

    return {
      pass: isValid,
      message: () => `Expected "${received}" ${isValid ? 'not ' : ''}to be a valid FEN`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Expected "${received}" to be a valid FEN, but got error: ${error}`
    }
  }
}

/**
 * Checks if a position is in check
 */
function toBeInCheck(received: string) {
  try {
    const chess = new Chess()
    chess.load(received)
    const inCheck = chess.inCheck()

    return {
      pass: inCheck,
      message: () => `Expected position ${inCheck ? 'not ' : ''}to be in check`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking if position is in check: ${error}`
    }
  }
}

/**
 * Checks if a position is checkmate
 */
function toBeCheckmate(received: string) {
  try {
    const chess = new Chess()
    chess.load(received)
    const isCheckmate = chess.isCheckmate()

    return {
      pass: isCheckmate,
      message: () => `Expected position ${isCheckmate ? 'not ' : ''}to be checkmate`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking if position is checkmate: ${error}`
    }
  }
}

/**
 * Checks if a position is stalemate
 */
function toBeStalemate(received: string) {
  try {
    const chess = new Chess()
    chess.load(received)
    const isStalemate = chess.isStalemate()

    return {
      pass: isStalemate,
      message: () => `Expected position ${isStalemate ? 'not ' : ''}to be stalemate`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking if position is stalemate: ${error}`
    }
  }
}

/**
 * Checks if a position has a specific legal move
 */
function toHaveLegalMove(received: string, move: string) {
  try {
    const chess = new Chess()
    chess.load(received)
    const moveResult = chess.move(move)

    return {
      pass: moveResult !== null,
      message: () => `Expected position ${moveResult ? 'not ' : ''}to have legal move "${move}"`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking if move "${move}" is legal: ${error}`
    }
  }
}

/**
 * Checks if a specific piece is on a specific square
 */
function toHavePieceOn(received: string, square: Square, piece: string) {
  try {
    const chess = new Chess()
    chess.load(received)
    const pieceOnSquare = chess.get(square)

    const expectedPiece = piece.toLowerCase()
    const expectedColor = piece === piece.toUpperCase() ? 'w' : 'b'

    const matches = pieceOnSquare &&
      pieceOnSquare.type === expectedPiece &&
      pieceOnSquare.color === expectedColor

    return {
      pass: matches,
      message: () => `Expected ${matches ? 'not ' : ''}to have piece "${piece}" on square ${square}`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking piece on square: ${error}`
    }
  }
}

/**
 * Checks if a color has material advantage
 */
function toHaveMaterialAdvantage(received: string, color: Color) {
  try {
    const chess = new Chess()
    chess.load(received)
    const board = chess.board()

    const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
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

    const hasAdvantage = color === 'w' ? whiteMaterial > blackMaterial : blackMaterial > whiteMaterial

    return {
      pass: hasAdvantage,
      message: () => `Expected ${color === 'w' ? 'White' : 'Black'} ${hasAdvantage ? 'not ' : ''}to have material advantage (White: ${whiteMaterial}, Black: ${blackMaterial})`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking material advantage: ${error}`
    }
  }
}

/**
 * Validates if a string is valid PGN
 */
function toBeValidPgn(received: string) {
  try {
    const chess = new Chess()
    const isValid = chess.loadPgn(received)

    return {
      pass: isValid,
      message: () => `Expected PGN ${isValid ? 'not ' : ''}to be valid`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error validating PGN: ${error}`
    }
  }
}

/**
 * Checks if a game has a specific number of moves
 */
function toHaveMoveCount(received: string, count: number) {
  try {
    const chess = new Chess()
    chess.loadPgn(received)
    const history = chess.history()

    return {
      pass: history.length === count,
      message: () => `Expected game to have ${count} moves, but has ${history.length}`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking move count: ${error}`
    }
  }
}

/**
 * Checks if a position is a draw by repetition
 */
function toBeDrawByRepetition(received: string) {
  try {
    const chess = new Chess()
    chess.load(received)
    const isDraw = chess.isThreefoldRepetition()

    return {
      pass: isDraw,
      message: () => `Expected position ${isDraw ? 'not ' : ''}to be a draw by repetition`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking draw by repetition: ${error}`
    }
  }
}

/**
 * Checks if a position is a draw by insufficient material
 */
function toBeDrawByInsufficientMaterial(received: string) {
  try {
    const chess = new Chess()
    chess.load(received)
    const isDraw = chess.isInsufficientMaterial()

    return {
      pass: isDraw,
      message: () => `Expected position ${isDraw ? 'not ' : ''}to be a draw by insufficient material`
    }
  } catch (error) {
    return {
      pass: false,
      message: () => `Error checking insufficient material: ${error}`
    }
  }
}

// Register all matchers
expect.extend({
  toBeValidFen,
  toBeInCheck,
  toBeCheckmate,
  toBeStalemate,
  toHaveLegalMove,
  toHavePieceOn,
  toHaveMaterialAdvantage,
  toBeValidPgn,
  toHaveMoveCount,
  toBeDrawByRepetition,
  toBeDrawByInsufficientMaterial,
})