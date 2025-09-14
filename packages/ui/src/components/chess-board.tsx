'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useGameStore, Square, Color, ChessPiece } from '@chessmind/chess-engine';
import { cn } from '../lib/utils';

interface ChessBoardProps {
  width?: number;
  height?: number;
  orientation?: Color;
  showCoordinates?: boolean;
  showLastMove?: boolean;
  allowMoves?: boolean;
  onMove?: (move: { from: Square; to: Square; promotion?: string }) => void;
  onSquareClick?: (square: Square) => void;
  className?: string;
}

interface DragState {
  isDragging: boolean;
  piece: ChessPiece | null;
  dragSquare: Square | null;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

const PIECE_UNICODE = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
} as const;

export function ChessBoard({
  width = 400,
  height = 400,
  orientation: propOrientation,
  showCoordinates = true,
  showLastMove = true,
  allowMoves = true,
  onMove,
  onSquareClick,
  className,
}: ChessBoardProps) {
  const {
    board,
    gameState,
    selectedSquare,
    legalMoves,
    lastMove,
    orientation: storeOrientation,
    selectSquare,
    makeMove,
    animationDuration,
  } = useGameStore();

  const boardRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    piece: null,
    dragSquare: null,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
  });

  const orientation = propOrientation || storeOrientation;
  const squareSize = Math.min(width, height) / 8;

  // Get all pieces from the board
  const pieces = board.getAllPieces();

  // Convert square notation to coordinates
  const squareToCoords = useCallback((square: Square) => {
    const file = square.charCodeAt(0) - 97; // a-h to 0-7
    const rank = parseInt(square[1]) - 1; // 1-8 to 0-7

    if (orientation === 'w') {
      return {
        x: file * squareSize,
        y: (7 - rank) * squareSize,
      };
    } else {
      return {
        x: (7 - file) * squareSize,
        y: rank * squareSize,
      };
    }
  }, [orientation, squareSize]);

  // Convert coordinates to square notation
  const coordsToSquare = useCallback((x: number, y: number): Square | null => {
    const file = Math.floor(x / squareSize);
    const rank = Math.floor(y / squareSize);

    if (file < 0 || file > 7 || rank < 0 || rank > 7) {
      return null;
    }

    if (orientation === 'w') {
      return `${String.fromCharCode(97 + file)}${8 - rank}` as Square;
    } else {
      return `${String.fromCharCode(97 + (7 - file))}${rank + 1}` as Square;
    }
  }, [orientation, squareSize]);

  // Handle square click
  const handleSquareClick = useCallback((square: Square) => {
    if (onSquareClick) {
      onSquareClick(square);
    }

    if (allowMoves) {
      selectSquare(square);
    }
  }, [allowMoves, onSquareClick, selectSquare]);

  // Mouse/touch event handlers
  const handleMouseDown = useCallback((e: React.MouseEvent | React.TouchEvent, square: Square) => {
    if (!allowMoves) return;

    e.preventDefault();
    const piece = board.getPiece(square);
    if (!piece || piece.color !== gameState.position.turn) return;

    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    setDragState({
      isDragging: true,
      piece,
      dragSquare: square,
      startX: x,
      startY: y,
      currentX: x,
      currentY: y,
    });

    selectSquare(square);
  }, [allowMoves, board, gameState.position.turn, selectSquare]);

  const handleMouseMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!dragState.isDragging || !boardRef.current) return;

    const rect = boardRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    setDragState(prev => ({
      ...prev,
      currentX: clientX - rect.left,
      currentY: clientY - rect.top,
    }));
  }, [dragState.isDragging]);

  const handleMouseUp = useCallback((e: MouseEvent | TouchEvent) => {
    if (!dragState.isDragging || !dragState.dragSquare || !boardRef.current) {
      setDragState({
        isDragging: false,
        piece: null,
        dragSquare: null,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0,
      });
      return;
    }

    const rect = boardRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.changedTouches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.changedTouches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const targetSquare = coordsToSquare(x, y);

    if (targetSquare && targetSquare !== dragState.dragSquare) {
      const move = { from: dragState.dragSquare, to: targetSquare };

      if (onMove) {
        onMove(move);
      } else {
        makeMove(move);
      }
    }

    setDragState({
      isDragging: false,
      piece: null,
      dragSquare: null,
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
    });
  }, [dragState, coordsToSquare, onMove, makeMove]);

  // Set up event listeners
  useEffect(() => {
    if (dragState.isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('touchmove', handleMouseMove);
      document.addEventListener('touchend', handleMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.removeEventListener('touchmove', handleMouseMove);
        document.removeEventListener('touchend', handleMouseUp);
      };
    }
  }, [dragState.isDragging, handleMouseMove, handleMouseUp]);

  // Render squares
  const renderSquares = () => {
    const squares = [];

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const square = orientation === 'w'
          ? `${String.fromCharCode(97 + file)}${8 - rank}` as Square
          : `${String.fromCharCode(97 + (7 - file))}${rank + 1}` as Square;

        const isLight = (file + rank) % 2 === 0;
        const isSelected = selectedSquare === square;
        const isLegalMove = legalMoves.includes(square);
        const isLastMove = showLastMove && (lastMove?.from === square || lastMove?.to === square);

        squares.push(
          <div
            key={square}
            className={cn(
              'absolute cursor-pointer transition-colors duration-200',
              isLight ? 'bg-amber-100' : 'bg-amber-600',
              isSelected && 'bg-yellow-400',
              isLastMove && 'bg-yellow-300',
              isLegalMove && 'ring-2 ring-green-400 ring-inset'
            )}
            style={{
              left: file * squareSize,
              top: rank * squareSize,
              width: squareSize,
              height: squareSize,
            }}
            onClick={() => handleSquareClick(square)}
          >
            {/* Legal move indicator */}
            {isLegalMove && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-3 h-3 bg-green-400 rounded-full opacity-60" />
              </div>
            )}

            {/* Coordinates */}
            {showCoordinates && (
              <>
                {file === (orientation === 'w' ? 0 : 7) && (
                  <span className="absolute top-0 left-1 text-xs font-semibold text-amber-800">
                    {orientation === 'w' ? 8 - rank : rank + 1}
                  </span>
                )}
                {rank === (orientation === 'w' ? 7 : 0) && (
                  <span className="absolute bottom-0 right-1 text-xs font-semibold text-amber-800">
                    {orientation === 'w' ? String.fromCharCode(97 + file) : String.fromCharCode(97 + (7 - file))}
                  </span>
                )}
              </>
            )}
          </div>
        );
      }
    }

    return squares;
  };

  // Render pieces
  const renderPieces = () => {
    return pieces
      .filter(piece => piece.square !== dragState.dragSquare)
      .map(piece => {
        const coords = squareToCoords(piece.square);
        const pieceSymbol = PIECE_UNICODE[`${piece.color}${piece.type.toUpperCase()}` as keyof typeof PIECE_UNICODE];

        return (
          <div
            key={piece.square}
            className={cn(
              'absolute flex items-center justify-center text-4xl select-none cursor-pointer',
              'transition-all duration-200 hover:scale-110'
            )}
            style={{
              left: coords.x,
              top: coords.y,
              width: squareSize,
              height: squareSize,
              transitionDuration: `${animationDuration}ms`,
            }}
            onMouseDown={(e) => handleMouseDown(e, piece.square)}
            onTouchStart={(e) => handleMouseDown(e, piece.square)}
          >
            {pieceSymbol}
          </div>
        );
      });
  };

  // Render dragging piece
  const renderDraggingPiece = () => {
    if (!dragState.isDragging || !dragState.piece) return null;

    const pieceSymbol = PIECE_UNICODE[`${dragState.piece.color}${dragState.piece.type.toUpperCase()}` as keyof typeof PIECE_UNICODE];

    return (
      <div
        className="absolute flex items-center justify-center text-4xl select-none pointer-events-none z-10"
        style={{
          left: dragState.currentX - squareSize / 2,
          top: dragState.currentY - squareSize / 2,
          width: squareSize,
          height: squareSize,
        }}
      >
        {pieceSymbol}
      </div>
    );
  };

  return (
    <div
      ref={boardRef}
      className={cn(
        'relative border-2 border-amber-800 bg-amber-100 select-none',
        className
      )}
      style={{
        width,
        height,
      }}
    >
      {renderSquares()}
      {renderPieces()}
      {renderDraggingPiece()}
    </div>
  );
}