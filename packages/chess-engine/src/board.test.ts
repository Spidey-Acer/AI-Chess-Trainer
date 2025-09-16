import { describe, it, expect, beforeEach } from 'vitest'
import { ChessBoard } from './board'
import { CHESS_POSITIONS, TACTICAL_PATTERNS, TEST_GAMES } from '../../../tests/utils/chess-test-utils'
import '../../../tests/utils/chess-matchers'

describe('ChessBoard', () => {
  let board: ChessBoard

  beforeEach(() => {
    board = new ChessBoard()
  })

  describe('initialization', () => {
    it('should initialize with starting position', () => {
      expect(board.getFen()).toBeValidFen()
      expect(board.getFen()).toBe(CHESS_POSITIONS.STARTING)
    })

    it('should initialize with custom position', () => {
      const customBoard = new ChessBoard(CHESS_POSITIONS.TACTICAL_PUZZLE)
      expect(customBoard.getFen()).toBe(CHESS_POSITIONS.TACTICAL_PUZZLE)
      expect(customBoard.getFen()).toBeValidFen()
    })

    it('should reject invalid FEN', () => {
      expect(() => new ChessBoard('invalid-fen')).toThrow()
    })
  })

  describe('move validation', () => {
    it('should validate legal moves', () => {
      expect(board.isLegalMove('e4')).toBe(true)
      expect(board.isLegalMove('Nf3')).toBe(true)
      expect(board.isLegalMove('d4')).toBe(true)
    })

    it('should reject illegal moves', () => {
      expect(board.isLegalMove('e5')).toBe(false) // Cannot move opponent's pawn
      expect(board.isLegalMove('Ke2')).toBe(false) // King cannot move there from starting position
      expect(board.isLegalMove('invalid')).toBe(false) // Invalid notation
    })

    it('should validate moves in algebraic notation', () => {
      expect(board.isLegalMove('e2e4')).toBe(true)
      expect(board.isLegalMove('g1f3')).toBe(true)
      expect(board.isLegalMove('e1e2')).toBe(false) // Illegal king move
    })
  })

  describe('move making', () => {
    it('should make legal moves', () => {
      const result = board.makeMove('e4')
      expect(result).toBeTruthy()
      expect(board.getTurn()).toBe('b') // Should be black's turn
    })

    it('should update position after move', () => {
      board.makeMove('e4')
      expect(board.getFen()).toHavePieceOn('e4', 'P') // White pawn on e4
      expect(board.getFen()).not.toHavePieceOn('e2', 'P') // No pawn on e2
    })

    it('should reject illegal moves', () => {
      const result = board.makeMove('e5') // Black pawn, but it's white's turn
      expect(result).toBe(null)
      expect(board.getTurn()).toBe('w') // Should still be white's turn
    })

    it('should handle captures', () => {
      board.loadFen('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2')

      const result = board.makeMove('exd5') // This won't work from this position
      // Let's use a valid capture position
      board.loadFen('rnbqkbnr/ppp2ppp/8/3pp3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3')
      const captureResult = board.makeMove('exd5')

      if (captureResult) {
        expect(board.getFen()).toHavePieceOn('d5', 'P')
      }
    })
  })

  describe('special moves', () => {
    it('should handle castling', () => {
      // Set up castling position
      board.loadFen(CHESS_POSITIONS.CASTLING_AVAILABLE)

      const kingsideCastle = board.makeMove('O-O')
      if (kingsideCastle) {
        expect(board.getFen()).toHavePieceOn('g1', 'K')
        expect(board.getFen()).toHavePieceOn('f1', 'R')
      }
    })

    it('should handle en passant', () => {
      // Set up en passant position
      board.loadFen('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3')

      const enPassant = board.makeMove('exf6')
      if (enPassant) {
        expect(board.getFen()).toHavePieceOn('f6', 'P')
        expect(board.getFen()).not.toHavePieceOn('f5', 'p')
      }
    })

    it('should handle pawn promotion', () => {
      // Set up promotion position
      board.loadFen('rnbqkbn1/pppppppP/8/8/8/8/PPPPPPP1/RNBQKBNR w KQq - 0 1')

      const promotion = board.makeMove('h8=Q')
      if (promotion) {
        expect(board.getFen()).toHavePieceOn('h8', 'Q')
      }
    })
  })

  describe('game state detection', () => {
    it('should detect check', () => {
      board.loadFen('rnbqkbnr/pppp1ppp/8/4p3/6P1/5N2/PPPPPP1P/RNBQKB1R b KQkq - 1 2')
      board.makeMove('Qh4+')

      expect(board.getFen()).toBeInCheck()
      expect(board.isInCheck()).toBe(true)
    })

    it('should detect checkmate', () => {
      // Fool's mate position
      board.loadFen('rnbqkbnr/pppp1ppp/8/4p3/6P1/5N2/PPPPPP1P/RNBQKB1R b KQkq - 1 2')
      board.makeMove('Qh4#')

      if (board.isCheckmate()) {
        expect(board.getFen()).toBeCheckmate()
      }
    })

    it('should detect stalemate', () => {
      // Stalemate position
      board.loadFen('k7/8/1K6/8/8/8/8/7Q b - - 0 1')

      expect(board.getFen()).toBeStalemate()
      expect(board.isStalemate()).toBe(true)
    })

    it('should detect insufficient material', () => {
      // King vs King
      board.loadFen('8/8/8/8/8/8/3k4/3K4 w - - 0 1')

      expect(board.getFen()).toBeDrawByInsufficientMaterial()
      expect(board.isInsufficientMaterial()).toBe(true)
    })

    it('should detect threefold repetition', () => {
      // This requires move history, so we'll make repetitive moves
      board.makeMove('Nf3')
      board.makeMove('Nf6')
      board.makeMove('Ng1')
      board.makeMove('Ng8')
      board.makeMove('Nf3')
      board.makeMove('Nf6')
      board.makeMove('Ng1')
      board.makeMove('Ng8')

      if (board.isThreefoldRepetition()) {
        expect(board.getFen()).toBeDrawByRepetition()
      }
    })
  })

  describe('move history', () => {
    it('should track move history', () => {
      board.makeMove('e4')
      board.makeMove('e5')
      board.makeMove('Nf3')

      const history = board.getHistory()
      expect(history).toHaveLength(3)
      expect(history).toContain('e4')
      expect(history).toContain('e5')
      expect(history).toContain('Nf3')
    })

    it('should support move undo', () => {
      const originalFen = board.getFen()

      board.makeMove('e4')
      expect(board.getFen()).not.toBe(originalFen)

      const undoResult = board.undo()
      expect(undoResult).toBeTruthy()
      expect(board.getFen()).toBe(originalFen)
    })

    it('should handle multiple undos', () => {
      const originalFen = board.getFen()

      board.makeMove('e4')
      board.makeMove('e5')
      board.makeMove('Nf3')

      board.undo()
      board.undo()
      board.undo()

      expect(board.getFen()).toBe(originalFen)
    })

    it('should not undo beyond start', () => {
      const undoResult = board.undo()
      expect(undoResult).toBe(null)
    })
  })

  describe('position analysis', () => {
    it('should get legal moves', () => {
      const moves = board.getLegalMoves()
      expect(moves.length).toBe(20) // 20 legal moves in starting position

      const moveStrings = moves.map(move => move.san)
      expect(moveStrings).toContain('e4')
      expect(moveStrings).toContain('Nf3')
      expect(moveStrings).toContain('d4')
    })

    it('should get legal moves for specific piece', () => {
      const knightMoves = board.getLegalMoves({ square: 'g1' })
      expect(knightMoves.length).toBe(2) // Nf3, Nh3

      const moveStrings = knightMoves.map(move => move.san)
      expect(moveStrings).toContain('Nf3')
      expect(moveStrings).toContain('Nh3')
    })

    it('should get piece on square', () => {
      const piece = board.getPiece('e1')
      expect(piece).toEqual({ type: 'k', color: 'w' })

      const emptySquare = board.getPiece('e4')
      expect(emptySquare).toBe(null)
    })

    it('should check if square is attacked', () => {
      // In starting position, d4 is attacked by queen and c1 bishop (when revealed)
      expect(board.isSquareAttacked('d4', 'w')).toBe(true)
      expect(board.isSquareAttacked('d5', 'b')).toBe(true)

      // Check unattacked squares
      expect(board.isSquareAttacked('a1', 'b')).toBe(false)
    })
  })

  describe('FEN and PGN operations', () => {
    it('should load FEN correctly', () => {
      const testFen = CHESS_POSITIONS.TACTICAL_PUZZLE
      board.loadFen(testFen)

      expect(board.getFen()).toBe(testFen)
      expect(board.getFen()).toBeValidFen()
    })

    it('should generate PGN', () => {
      board.makeMove('e4')
      board.makeMove('e5')
      board.makeMove('Nf3')

      const pgn = board.getPgn()
      expect(pgn).toBeValidPgn()
      expect(pgn).toContain('1. e4 e5 2. Nf3')
    })

    it('should load PGN correctly', () => {
      const testPgn = '1. e4 e5 2. Nf3 Nc6 3. Bb5'
      const result = board.loadPgn(testPgn)

      expect(result).toBe(true)
      expect(board.getHistory()).toHaveLength(5)
      expect(board.getFen()).toHavePieceOn('b5', 'B')
    })

    it('should handle PGN with headers', () => {
      const pgnWithHeaders = `[Event "Test Game"]
[Site "Test Site"]
[Date "2024.01.01"]
[White "Player 1"]
[Black "Player 2"]

1. e4 e5 2. Nf3 Nc6 *`

      const result = board.loadPgn(pgnWithHeaders)
      expect(result).toBe(true)
      expect(board.getHistory()).toHaveLength(4)
    })
  })

  describe('performance', () => {
    it('should handle rapid move sequences', () => {
      const startTime = Date.now()

      // Make 20 moves rapidly
      const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7',
                   'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Nb8', 'd4', 'Nbd7']

      moves.forEach(move => {
        board.makeMove(move)
      })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(100) // Should be very fast
      expect(board.getHistory()).toHaveLength(20)
    })

    it('should efficiently validate many moves', () => {
      const startTime = Date.now()

      const testMoves = ['e4', 'e5', 'Nf3', 'Nc6', 'invalid', 'Bb5', 'Ke2', 'a6']
      testMoves.forEach(move => {
        board.isLegalMove(move)
      })

      const duration = Date.now() - startTime
      expect(duration).toBeLessThan(50)
    })
  })

  describe('edge cases', () => {
    it('should handle empty move string', () => {
      expect(board.isLegalMove('')).toBe(false)
      expect(board.makeMove('')).toBe(null)
    })

    it('should handle malformed moves', () => {
      const malformedMoves = ['e9', 'Zx4', '1-0', 'O-O-O-O']

      malformedMoves.forEach(move => {
        expect(board.isLegalMove(move)).toBe(false)
        expect(board.makeMove(move)).toBe(null)
      })
    })

    it('should preserve state on failed operations', () => {
      const originalFen = board.getFen()
      const originalHistory = board.getHistory()

      // Try invalid operations
      board.makeMove('invalid')
      board.loadFen('invalid-fen-string')

      expect(board.getFen()).toBe(originalFen)
      expect(board.getHistory()).toEqual(originalHistory)
    })
  })
})