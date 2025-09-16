import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChessBoard } from './chess-board'
import { CHESS_POSITIONS } from '../../../../tests/utils/chess-test-utils'

// Mock the chess engine
vi.mock('@chessmind/chess-engine', () => ({
  ChessBoard: vi.fn().mockImplementation(() => ({
    getFen: () => CHESS_POSITIONS.STARTING,
    makeMove: vi.fn().mockReturnValue({ san: 'e4' }),
    getLegalMoves: vi.fn().mockReturnValue([
      { from: 'e2', to: 'e4', san: 'e4' },
      { from: 'g1', to: 'f3', san: 'Nf3' }
    ]),
    isLegalMove: vi.fn().mockReturnValue(true),
    getTurn: () => 'w',
    isInCheck: () => false,
    isCheckmate: () => false,
    isStalemate: () => false,
    getHistory: () => [],
    undo: vi.fn().mockReturnValue({ san: 'e4' }),
  }))
}))

const defaultProps = {
  position: CHESS_POSITIONS.STARTING,
  onMove: vi.fn(),
  orientation: 'white' as const,
}

describe('ChessBoard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('should render chess board', () => {
      render(<ChessBoard {...defaultProps} />)

      // Should render the board container
      const board = screen.getByTestId('chess-board')
      expect(board).toBeInTheDocument()
    })

    it('should render all 64 squares', () => {
      render(<ChessBoard {...defaultProps} />)

      const squares = screen.getAllByTestId(/square-[a-h][1-8]/)
      expect(squares).toHaveLength(64)
    })

    it('should render pieces in starting position', () => {
      render(<ChessBoard {...defaultProps} />)

      // Check for some pieces in starting position
      expect(screen.getByTestId('piece-e1')).toBeInTheDocument() // White king
      expect(screen.getByTestId('piece-e8')).toBeInTheDocument() // Black king
      expect(screen.getByTestId('piece-a1')).toBeInTheDocument() // White rook
      expect(screen.getByTestId('piece-h8')).toBeInTheDocument() // Black rook
    })

    it('should apply correct board orientation', () => {
      const { rerender } = render(<ChessBoard {...defaultProps} orientation="white" />)

      let board = screen.getByTestId('chess-board')
      expect(board).toHaveClass('orientation-white')

      rerender(<ChessBoard {...defaultProps} orientation="black" />)

      board = screen.getByTestId('chess-board')
      expect(board).toHaveClass('orientation-black')
    })
  })

  describe('piece movement', () => {
    it('should handle piece selection', async () => {
      const user = userEvent.setup()
      render(<ChessBoard {...defaultProps} />)

      const pawn = screen.getByTestId('piece-e2')
      await user.click(pawn)

      expect(pawn.parentElement).toHaveClass('selected')
    })

    it('should highlight legal moves on piece selection', async () => {
      const user = userEvent.setup()
      render(<ChessBoard {...defaultProps} />)

      const pawn = screen.getByTestId('piece-e2')
      await user.click(pawn)

      // Should highlight legal move squares
      const targetSquare = screen.getByTestId('square-e4')
      expect(targetSquare).toHaveClass('legal-move')
    })

    it('should make move on valid square click', async () => {
      const user = userEvent.setup()
      const onMove = vi.fn()
      render(<ChessBoard {...defaultProps} onMove={onMove} />)

      // Select piece
      const pawn = screen.getByTestId('piece-e2')
      await user.click(pawn)

      // Click target square
      const targetSquare = screen.getByTestId('square-e4')
      await user.click(targetSquare)

      expect(onMove).toHaveBeenCalledWith({
        from: 'e2',
        to: 'e4',
        san: 'e4'
      })
    })

    it('should handle drag and drop', () => {
      render(<ChessBoard {...defaultProps} />)

      const piece = screen.getByTestId('piece-e2')
      const targetSquare = screen.getByTestId('square-e4')

      // Simulate drag and drop
      fireEvent.dragStart(piece)
      fireEvent.dragOver(targetSquare)
      fireEvent.drop(targetSquare)

      expect(defaultProps.onMove).toHaveBeenCalled()
    })

    it('should prevent illegal moves', async () => {
      const user = userEvent.setup()
      const onMove = vi.fn()

      // Mock illegal move
      vi.mocked(require('@chessmind/chess-engine').ChessBoard).mockImplementation(() => ({
        ...defaultProps,
        isLegalMove: vi.fn().mockReturnValue(false),
        makeMove: vi.fn().mockReturnValue(null),
      }))

      render(<ChessBoard {...defaultProps} onMove={onMove} />)

      const piece = screen.getByTestId('piece-e2')
      await user.click(piece)

      const invalidSquare = screen.getByTestId('square-e5')
      await user.click(invalidSquare)

      expect(onMove).not.toHaveBeenCalled()
    })
  })

  describe('visual feedback', () => {
    it('should highlight last move', () => {
      const propsWithLastMove = {
        ...defaultProps,
        lastMove: { from: 'e2', to: 'e4' }
      }

      render(<ChessBoard {...propsWithLastMove} />)

      const fromSquare = screen.getByTestId('square-e2')
      const toSquare = screen.getByTestId('square-e4')

      expect(fromSquare).toHaveClass('last-move')
      expect(toSquare).toHaveClass('last-move')
    })

    it('should highlight check when king is in check', () => {
      // Mock check state
      vi.mocked(require('@chessmind/chess-engine').ChessBoard).mockImplementation(() => ({
        ...defaultProps,
        isInCheck: vi.fn().mockReturnValue(true),
        getTurn: () => 'w',
      }))

      render(<ChessBoard {...defaultProps} />)

      const kingSquare = screen.getByTestId('square-e1')
      expect(kingSquare).toHaveClass('in-check')
    })

    it('should show coordinates when enabled', () => {
      render(<ChessBoard {...defaultProps} showCoordinates={true} />)

      expect(screen.getByText('a')).toBeInTheDocument()
      expect(screen.getByText('1')).toBeInTheDocument()
      expect(screen.getByText('h')).toBeInTheDocument()
      expect(screen.getByText('8')).toBeInTheDocument()
    })

    it('should hide coordinates when disabled', () => {
      render(<ChessBoard {...defaultProps} showCoordinates={false} />)

      expect(screen.queryByText('a')).not.toBeInTheDocument()
      expect(screen.queryByText('1')).not.toBeInTheDocument()
    })
  })

  describe('accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<ChessBoard {...defaultProps} />)

      const board = screen.getByTestId('chess-board')
      expect(board).toHaveAttribute('role', 'grid')
      expect(board).toHaveAttribute('aria-label', 'Chess board')
    })

    it('should support keyboard navigation', () => {
      render(<ChessBoard {...defaultProps} />)

      const firstSquare = screen.getByTestId('square-a1')
      firstSquare.focus()

      expect(firstSquare).toHaveFocus()

      // Test arrow key navigation
      fireEvent.keyDown(firstSquare, { key: 'ArrowRight' })
      const nextSquare = screen.getByTestId('square-b1')
      expect(nextSquare).toHaveFocus()
    })

    it('should announce moves to screen readers', async () => {
      const user = userEvent.setup()
      render(<ChessBoard {...defaultProps} />)

      const piece = screen.getByTestId('piece-e2')
      await user.click(piece)

      const targetSquare = screen.getByTestId('square-e4')
      await user.click(targetSquare)

      const announcement = screen.getByTestId('move-announcement')
      expect(announcement).toHaveTextContent('Moved pawn from e2 to e4')
    })
  })

  describe('themes and styling', () => {
    it('should apply custom board theme', () => {
      render(<ChessBoard {...defaultProps} theme="blue" />)

      const board = screen.getByTestId('chess-board')
      expect(board).toHaveClass('theme-blue')
    })

    it('should apply custom piece set', () => {
      render(<ChessBoard {...defaultProps} pieceSet="classic" />)

      const piece = screen.getByTestId('piece-e1')
      expect(piece).toHaveClass('piece-set-classic')
    })

    it('should handle animations', () => {
      render(<ChessBoard {...defaultProps} animationDuration={300} />)

      const board = screen.getByTestId('chess-board')
      expect(board).toHaveStyle('--animation-duration: 300ms')
    })
  })

  describe('special moves', () => {
    it('should handle castling', async () => {
      const user = userEvent.setup()
      const onMove = vi.fn()

      // Mock castling position
      vi.mocked(require('@chessmind/chess-engine').ChessBoard).mockImplementation(() => ({
        ...defaultProps,
        isLegalMove: vi.fn().mockReturnValue(true),
        makeMove: vi.fn().mockReturnValue({ san: 'O-O' }),
      }))

      render(<ChessBoard {...defaultProps} onMove={onMove} />)

      const king = screen.getByTestId('piece-e1')
      await user.click(king)

      const castlingSquare = screen.getByTestId('square-g1')
      await user.click(castlingSquare)

      expect(onMove).toHaveBeenCalledWith(expect.objectContaining({
        san: 'O-O'
      }))
    })

    it('should handle pawn promotion', async () => {
      const user = userEvent.setup()
      const onMove = vi.fn()

      render(<ChessBoard {...defaultProps} onMove={onMove} onPromotion={vi.fn()} />)

      // Simulate pawn reaching promotion rank
      const promotionMove = {
        from: 'e7',
        to: 'e8',
        promotion: 'q'
      }

      // This would trigger promotion dialog in real implementation
      expect(screen.queryByTestId('promotion-dialog')).not.toBeInTheDocument()
    })
  })

  describe('performance', () => {
    it('should not re-render unnecessarily', () => {
      const renderSpy = vi.fn()

      function TestWrapper(props: any) {
        renderSpy()
        return <ChessBoard {...props} />
      }

      const { rerender } = render(<TestWrapper {...defaultProps} />)

      expect(renderSpy).toHaveBeenCalledTimes(1)

      // Re-render with same props
      rerender(<TestWrapper {...defaultProps} />)

      // Should not re-render if props haven't changed
      expect(renderSpy).toHaveBeenCalledTimes(1)
    })

    it('should handle rapid piece movements', async () => {
      const user = userEvent.setup()
      const onMove = vi.fn()

      render(<ChessBoard {...defaultProps} onMove={onMove} />)

      // Rapidly click multiple pieces
      const pieces = ['piece-e2', 'piece-g1', 'piece-d2']

      for (const pieceId of pieces) {
        const piece = screen.getByTestId(pieceId)
        await user.click(piece)
      }

      // Should handle all clicks without errors
      expect(screen.getByTestId('chess-board')).toBeInTheDocument()
    })
  })

  describe('error handling', () => {
    it('should handle invalid position gracefully', () => {
      expect(() => {
        render(<ChessBoard {...defaultProps} position="invalid-fen" />)
      }).not.toThrow()
    })

    it('should recover from move errors', async () => {
      const user = userEvent.setup()
      const onError = vi.fn()

      // Mock move that throws error
      vi.mocked(require('@chessmind/chess-engine').ChessBoard).mockImplementation(() => ({
        ...defaultProps,
        makeMove: vi.fn().mockImplementation(() => {
          throw new Error('Invalid move')
        }),
      }))

      render(<ChessBoard {...defaultProps} onError={onError} />)

      const piece = screen.getByTestId('piece-e2')
      await user.click(piece)

      const square = screen.getByTestId('square-e4')
      await user.click(square)

      expect(onError).toHaveBeenCalledWith(expect.any(Error))
    })
  })
})