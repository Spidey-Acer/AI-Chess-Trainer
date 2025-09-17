"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Square, PieceSymbol, Color } from "chess.js";
import { ChessBoard, ChessMove, ChessPiece } from "@chessmind/chess-engine";
import { cn } from "@chessmind/utils";

interface DragState {
  isDragging: boolean;
  piece?: ChessPiece;
  startSquare?: Square;
  currentX: number;
  currentY: number;
  offset: { x: number; y: number };
}

interface HighlightState {
  selectedSquare?: Square;
  legalMoves: Square[];
  lastMove?: { from: Square; to: Square };
  checkSquare?: Square;
  premoveSquare?: { from: Square; to: Square };
}

interface ChessBoardInteractiveProps {
  board: ChessBoard;
  orientation?: Color;
  showCoordinates?: boolean;
  showLegalMoves?: boolean;
  allowMoves?: boolean;
  allowPremove?: boolean;
  size?: number;
  pieceTheme?: string;
  boardTheme?: string;
  animationDuration?: number;
  onMove?: (move: ChessMove) => void;
  onSquareClick?: (square: Square) => void;
  onPieceSelect?: (piece: ChessPiece) => void;
  className?: string;
}

export function ChessBoardInteractive({
  board,
  orientation = "w",
  showCoordinates = true,
  showLegalMoves = true,
  allowMoves = true,
  allowPremove = false,
  size = 480,
  pieceTheme = "classic",
  boardTheme = "brown",
  animationDuration = 250,
  onMove,
  onSquareClick,
  onPieceSelect,
  className,
}: ChessBoardInteractiveProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [pieces, setPieces] = useState<ChessPiece[]>([]);
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    currentX: 0,
    currentY: 0,
    offset: { x: 0, y: 0 },
  });
  const [highlights, setHighlights] = useState<HighlightState>({
    legalMoves: [],
  });
  const [isAnimating, setIsAnimating] = useState(false);

  // Update pieces when board changes
  useEffect(() => {
    setPieces(board.getAllPieces());
    updateHighlights();
  }, [board]);

  const updateHighlights = useCallback(() => {
    const gameState = board.getGameState();
    const kingSquare = board.isInCheck()
      ? board.getKingSquare(gameState.position.turn)
      : undefined;

    setHighlights(prev => ({
      ...prev,
      checkSquare: kingSquare || undefined,
      lastMove: gameState.moves.length > 0
        ? {
            from: gameState.moves[gameState.currentMoveIndex]?.from,
            to: gameState.moves[gameState.currentMoveIndex]?.to
          }
        : undefined,
    }));
  }, [board]);

  const getSquareFromPosition = useCallback((x: number, y: number): Square | null => {
    if (!boardRef.current) return null;

    const rect = boardRef.current.getBoundingClientRect();
    const squareSize = rect.width / 8;

    const relativeX = x - rect.left;
    const relativeY = y - rect.top;

    let file = Math.floor(relativeX / squareSize);
    let rank = Math.floor(relativeY / squareSize);

    // Adjust for orientation
    if (orientation === "b") {
      file = 7 - file;
      rank = 7 - rank;
    } else {
      rank = 7 - rank; // Flip rank for white orientation
    }

    if (file >= 0 && file <= 7 && rank >= 0 && rank <= 7) {
      return `${String.fromCharCode(97 + file)}${rank + 1}` as Square;
    }

    return null;
  }, [orientation]);

  const getSquarePosition = useCallback((square: Square) => {
    let file = square.charCodeAt(0) - 97; // a-h to 0-7
    let rank = parseInt(square[1]) - 1; // 1-8 to 0-7

    if (orientation === "b") {
      file = 7 - file;
      rank = 7 - rank;
    } else {
      rank = 7 - rank; // Flip rank for white orientation
    }

    const squareSize = size / 8;
    return {
      x: file * squareSize,
      y: rank * squareSize,
    };
  }, [orientation, size]);

  const handleSquareClick = useCallback((square: Square) => {
    if (!allowMoves) {
      onSquareClick?.(square);
      return;
    }

    const piece = board.getPiece(square);

    // If we have a selected square and click on a different square
    if (highlights.selectedSquare && highlights.selectedSquare !== square) {
      // Try to make a move
      const move = board.makeMove({
        from: highlights.selectedSquare,
        to: square,
      });

      if (move) {
        onMove?.(move);
        setHighlights({ legalMoves: [] });
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), animationDuration);
      } else {
        // Invalid move, select new piece if any
        if (piece && piece.color === board.getCurrentPosition().turn) {
          selectSquare(square);
        } else {
          setHighlights({ legalMoves: [] });
        }
      }
    } else {
      // Select or deselect square
      if (piece && piece.color === board.getCurrentPosition().turn) {
        selectSquare(square);
      } else {
        setHighlights({ legalMoves: [] });
      }
    }

    onSquareClick?.(square);
  }, [allowMoves, highlights.selectedSquare, board, onMove, onSquareClick, animationDuration]);

  const selectSquare = useCallback((square: Square) => {
    const piece = board.getPiece(square);
    if (piece) {
      const legalMoves = board.getLegalMovesDetailed(square).map(move => move.to);
      setHighlights({
        ...highlights,
        selectedSquare: square,
        legalMoves: showLegalMoves ? legalMoves : [],
      });
      onPieceSelect?.(piece);
    }
  }, [board, highlights, showLegalMoves, onPieceSelect]);

  const handleMouseDown = useCallback((e: React.MouseEvent, piece: ChessPiece) => {
    if (!allowMoves || piece.color !== board.getCurrentPosition().turn) return;

    e.preventDefault();
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;

    const squareSize = size / 8;
    const offset = {
      x: e.clientX - (rect.left + getSquarePosition(piece.square).x + squareSize / 2),
      y: e.clientY - (rect.top + getSquarePosition(piece.square).y + squareSize / 2),
    };

    setDragState({
      isDragging: true,
      piece,
      startSquare: piece.square,
      currentX: e.clientX,
      currentY: e.clientY,
      offset,
    });

    selectSquare(piece.square);
  }, [allowMoves, board, size, getSquarePosition, selectSquare]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragState.isDragging) return;

    setDragState(prev => ({
      ...prev,
      currentX: e.clientX,
      currentY: e.clientY,
    }));
  }, [dragState.isDragging]);

  const handleMouseUp = useCallback((e: MouseEvent) => {
    if (!dragState.isDragging || !dragState.startSquare) return;

    const targetSquare = getSquareFromPosition(e.clientX, e.clientY);

    if (targetSquare && targetSquare !== dragState.startSquare) {
      const move = board.makeMove({
        from: dragState.startSquare,
        to: targetSquare,
      });

      if (move) {
        onMove?.(move);
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), animationDuration);
      }
    }

    setDragState({
      isDragging: false,
      currentX: 0,
      currentY: 0,
      offset: { x: 0, y: 0 },
    });

    setHighlights(prev => ({ ...prev, legalMoves: [] }));
  }, [dragState, getSquareFromPosition, board, onMove, animationDuration]);

  // Set up global mouse event listeners
  useEffect(() => {
    if (dragState.isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "grabbing";

      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
        document.body.style.cursor = "";
      };
    }
  }, [dragState.isDragging, handleMouseMove, handleMouseUp]);

  const renderSquare = (file: number, rank: number) => {
    const actualFile = orientation === "b" ? 7 - file : file;
    const actualRank = orientation === "b" ? 7 - rank : rank;
    const square = `${String.fromCharCode(97 + actualFile)}${actualRank + 1}` as Square;

    const isLight = (file + rank) % 2 === 0;
    const isSelected = highlights.selectedSquare === square;
    const isLegalMove = highlights.legalMoves.includes(square);
    const isLastMove = highlights.lastMove?.from === square || highlights.lastMove?.to === square;
    const isCheck = highlights.checkSquare === square;
    const isPremove = highlights.premoveSquare?.from === square || highlights.premoveSquare?.to === square;

    return (
      <div
        key={square}
        className={cn(
          "relative flex items-center justify-center cursor-pointer transition-colors duration-150",
          isLight ? "bg-amber-100" : "bg-amber-800",
          isSelected && "bg-yellow-400",
          isLastMove && "bg-yellow-300",
          isCheck && "bg-red-400",
          isPremove && "bg-blue-300",
          boardTheme === "green" && [
            isLight ? "bg-green-100" : "bg-green-700",
          ],
          boardTheme === "blue" && [
            isLight ? "bg-blue-100" : "bg-blue-700",
          ]
        )}
        onClick={() => handleSquareClick(square)}
        style={{
          width: `${size / 8}px`,
          height: `${size / 8}px`,
        }}
      >
        {/* Legal move indicator */}
        {isLegalMove && (
          <div
            className={cn(
              "absolute rounded-full",
              board.getPiece(square)
                ? "border-4 border-green-500 inset-1"
                : "bg-green-500 w-6 h-6"
            )}
          />
        )}

        {/* Coordinates */}
        {showCoordinates && (
          <>
            {file === 0 && (
              <div className="absolute left-1 top-1 text-xs font-semibold opacity-60 select-none">
                {orientation === "w" ? 8 - rank : rank + 1}
              </div>
            )}
            {rank === 7 && (
              <div className="absolute right-1 bottom-1 text-xs font-semibold opacity-60 select-none">
                {String.fromCharCode(97 + (orientation === "w" ? file : 7 - file))}
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  const renderPiece = (piece: ChessPiece) => {
    const isDragging = dragState.isDragging && dragState.piece?.square === piece.square;
    const position = getSquarePosition(piece.square);
    const squareSize = size / 8;

    // Use different rendering for dragging piece
    if (isDragging) {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return null;

      return (
        <div
          key={`${piece.square}-dragging`}
          className="fixed pointer-events-none z-50 transition-none"
          style={{
            left: dragState.currentX - dragState.offset.x,
            top: dragState.currentY - dragState.offset.y,
            width: squareSize,
            height: squareSize,
            transform: "scale(1.1)",
          }}
        >
          <PieceComponent
            piece={piece}
            size={squareSize}
            theme={pieceTheme}
            className="drop-shadow-lg"
          />
        </div>
      );
    }

    return (
      <div
        key={piece.square}
        className={cn(
          "absolute cursor-grab active:cursor-grabbing select-none transition-all",
          isAnimating ? `duration-${animationDuration}` : "duration-0",
          dragState.isDragging && dragState.startSquare === piece.square && "opacity-50"
        )}
        style={{
          left: position.x,
          top: position.y,
          width: squareSize,
          height: squareSize,
          zIndex: 10,
        }}
        onMouseDown={(e) => handleMouseDown(e, piece)}
      >
        <PieceComponent piece={piece} size={squareSize} theme={pieceTheme} />
      </div>
    );
  };

  return (
    <div className={cn("relative select-none", className)}>
      <div
        ref={boardRef}
        className="relative border-2 border-gray-800 shadow-lg"
        style={{ width: size, height: size }}
      >
        {/* Board squares */}
        <div className="grid grid-cols-8 grid-rows-8 h-full w-full">
          {Array.from({ length: 64 }, (_, i) => {
            const file = i % 8;
            const rank = Math.floor(i / 8);
            return renderSquare(file, rank);
          })}
        </div>

        {/* Pieces */}
        <div className="absolute inset-0">
          {pieces.map(renderPiece)}
        </div>

        {/* Dragging piece overlay */}
        {dragState.isDragging && dragState.piece && renderPiece(dragState.piece)}
      </div>
    </div>
  );
}

interface PieceComponentProps {
  piece: ChessPiece;
  size: number;
  theme?: string;
  className?: string;
}

function PieceComponent({ piece, size, theme = "classic", className }: PieceComponentProps) {
  const pieceSymbol = piece.color === "w"
    ? piece.type.toUpperCase()
    : piece.type.toLowerCase();

  // Unicode chess pieces
  const unicodePieces: Record<string, string> = {
    K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
    k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
  };

  return (
    <div
      className={cn(
        "flex items-center justify-center text-4xl font-bold transition-transform hover:scale-105",
        className
      )}
      style={{
        fontSize: size * 0.8,
        width: size,
        height: size,
        color: piece.color === "w" ? "#f8f9fa" : "#212529",
        textShadow: piece.color === "w"
          ? "1px 1px 2px rgba(0,0,0,0.8)"
          : "1px 1px 2px rgba(255,255,255,0.5)",
      }}
    >
      {unicodePieces[pieceSymbol]}
    </div>
  );
}