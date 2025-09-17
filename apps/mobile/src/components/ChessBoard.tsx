import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  PanGestureHandler,
  TapGestureHandler,
  GestureHandlerRootView,
  State,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedGestureHandler,
  runOnJS,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Rect, Circle, Path, G } from 'react-native-svg';

import { useChessEngine } from '../contexts/ChessEngineContext';
import { useTheme } from '../contexts/ThemeContext';
import { ChessPiece } from './ChessPiece';

const { width: screenWidth } = Dimensions.get('window');
const BOARD_SIZE = screenWidth - 32; // 16px padding on each side
const SQUARE_SIZE = BOARD_SIZE / 8;

export interface ChessBoardProps {
  interactive?: boolean;
  showCoordinates?: boolean;
  showLastMove?: boolean;
  showLegalMoves?: boolean;
  flipped?: boolean;
  animationDuration?: number;
  onSquarePress?: (square: string) => void;
  onPieceMove?: (from: string, to: string) => void;
  highlightSquares?: string[];
  arrowFrom?: string;
  arrowTo?: string;
}

interface Square {
  file: number;
  rank: number;
  square: string;
  piece?: string;
  isLight: boolean;
}

export function ChessBoard({
  interactive = true,
  showCoordinates = true,
  showLastMove = true,
  showLegalMoves = true,
  flipped = false,
  animationDuration = 200,
  onSquarePress,
  onPieceMove,
  highlightSquares = [],
  arrowFrom,
  arrowTo,
}: ChessBoardProps) {
  const { currentGame, getLegalMoves, makeMove } = useChessEngine();
  const { colors } = useTheme();

  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<string[]>([]);
  const [draggedPiece, setDraggedPiece] = useState<string | null>(null);

  // Animation values
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragScale = useSharedValue(1);

  // Generate board squares
  const generateSquares = useCallback((): Square[] => {
    const squares: Square[] = [];

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const actualRank = flipped ? rank : 7 - rank;
        const actualFile = flipped ? 7 - file : file;

        const square = String.fromCharCode(97 + actualFile) + (actualRank + 1);
        const isLight = (file + rank) % 2 === 0;

        squares.push({
          file: actualFile,
          rank: actualRank,
          square,
          isLight,
        });
      }
    }

    return squares;
  }, [flipped]);

  const squares = generateSquares();

  // Get piece at square
  const getPieceAt = useCallback((square: string): string | undefined => {
    if (!currentGame?.position.fen) return undefined;

    // Parse FEN to get piece positions
    const fenParts = currentGame.position.fen.split(' ');
    const position = fenParts[0];
    const ranks = position.split('/');

    const file = square.charCodeAt(0) - 97; // a=0, b=1, etc.
    const rank = parseInt(square[1]) - 1;

    const rankData = ranks[7 - rank];
    let fileIndex = 0;

    for (const char of rankData) {
      if (/\d/.test(char)) {
        fileIndex += parseInt(char);
      } else {
        if (fileIndex === file) {
          return char;
        }
        fileIndex++;
      }
    }

    return undefined;
  }, [currentGame?.position.fen]);

  // Handle square tap
  const handleSquareTap = useCallback((square: string) => {
    if (!interactive) return;

    onSquarePress?.(square);

    if (selectedSquare) {
      if (selectedSquare === square) {
        // Deselect
        setSelectedSquare(null);
        setLegalMoves([]);
      } else {
        // Try to make move
        const moveUci = selectedSquare + square;
        if (legalMoves.includes(square)) {
          makeMove(moveUci).then(() => {
            onPieceMove?.(selectedSquare, square);
            setSelectedSquare(null);
            setLegalMoves([]);
          }).catch(console.error);
        } else {
          // Select new square if it has a piece
          const piece = getPieceAt(square);
          if (piece && !draggedPiece) {
            setSelectedSquare(square);
            setLegalMoves(getLegalMoves(square));
          } else {
            setSelectedSquare(null);
            setLegalMoves([]);
          }
        }
      }
    } else {
      // Select square if it has a piece
      const piece = getPieceAt(square);
      if (piece && !draggedPiece) {
        setSelectedSquare(square);
        setLegalMoves(getLegalMoves(square));
      }
    }
  }, [
    interactive,
    selectedSquare,
    legalMoves,
    draggedPiece,
    onSquarePress,
    onPieceMove,
    makeMove,
    getPieceAt,
    getLegalMoves,
  ]);

  // Drag gesture handler
  const dragGestureHandler = useAnimatedGestureHandler({
    onStart: (_, context: any) => {
      if (!interactive) return;

      dragScale.value = withSpring(1.2);
      context.startX = dragX.value;
      context.startY = dragY.value;
    },
    onActive: (event, context: any) => {
      if (!interactive) return;

      dragX.value = context.startX + event.translationX;
      dragY.value = context.startY + event.translationY;
    },
    onEnd: (event) => {
      if (!interactive) return;

      dragScale.value = withSpring(1);

      // Calculate drop square
      const boardX = event.absoluteX - 16; // Account for padding
      const boardY = event.absoluteY - 16;

      if (boardX >= 0 && boardX <= BOARD_SIZE && boardY >= 0 && boardY <= BOARD_SIZE) {
        const file = Math.floor(boardX / SQUARE_SIZE);
        const rank = Math.floor(boardY / SQUARE_SIZE);

        const actualFile = flipped ? 7 - file : file;
        const actualRank = flipped ? rank : 7 - rank;
        const dropSquare = String.fromCharCode(97 + actualFile) + (actualRank + 1);

        if (selectedSquare && legalMoves.includes(dropSquare)) {
          runOnJS(makeMove)(selectedSquare + dropSquare);
          runOnJS(onPieceMove)?.(selectedSquare, dropSquare);
        }
      }

      // Reset position
      dragX.value = withTiming(0, { duration: animationDuration });
      dragY.value = withTiming(0, { duration: animationDuration });

      runOnJS(setSelectedSquare)(null);
      runOnJS(setLegalMoves)([]);
      runOnJS(setDraggedPiece)(null);
    },
  });

  // Animated style for dragged piece
  const draggedPieceStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: dragX.value },
      { translateY: dragY.value },
      { scale: dragScale.value },
    ],
    zIndex: 1000,
  }));

  // Get square position
  const getSquarePosition = useCallback((square: string) => {
    const file = square.charCodeAt(0) - 97;
    const rank = parseInt(square[1]) - 1;

    const displayFile = flipped ? 7 - file : file;
    const displayRank = flipped ? rank : 7 - rank;

    return {
      x: displayFile * SQUARE_SIZE,
      y: displayRank * SQUARE_SIZE,
    };
  }, [flipped]);

  // Render coordinate labels
  const renderCoordinates = () => {
    if (!showCoordinates) return null;

    const files = flipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = flipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];

    return (
      <>
        {/* File labels */}
        {files.map((file, index) => (
          <Text
            key={`file-${file}`}
            style={[
              styles.coordinateLabel,
              {
                color: colors.onSurfaceVariant,
                left: index * SQUARE_SIZE + SQUARE_SIZE / 2 - 6,
                bottom: -20,
              },
            ]}
          >
            {file}
          </Text>
        ))}

        {/* Rank labels */}
        {ranks.map((rank, index) => (
          <Text
            key={`rank-${rank}`}
            style={[
              styles.coordinateLabel,
              {
                color: colors.onSurfaceVariant,
                left: -20,
                top: index * SQUARE_SIZE + SQUARE_SIZE / 2 - 8,
              },
            ]}
          >
            {rank}
          </Text>
        ))}
      </>
    );
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={[styles.board, { backgroundColor: colors.surface }]}>
        {/* Board squares */}
        {squares.map((square) => {
          const piece = getPieceAt(square.square);
          const isSelected = selectedSquare === square.square;
          const isLegalMove = legalMoves.includes(square.square);
          const isHighlighted = highlightSquares.includes(square.square);
          const isLastMove = showLastMove && currentGame?.moves.length > 0 &&
            (currentGame.moves[currentGame.moves.length - 1].from === square.square ||
             currentGame.moves[currentGame.moves.length - 1].to === square.square);

          const squareStyle = [
            styles.square,
            {
              backgroundColor: square.isLight ? colors.lightSquare : colors.darkSquare,
              left: (square.file) * SQUARE_SIZE,
              top: (flipped ? square.rank : 7 - square.rank) * SQUARE_SIZE,
            },
            isSelected && { backgroundColor: colors.selectedSquare },
            isLastMove && { backgroundColor: colors.highlightSquare },
            isHighlighted && { backgroundColor: colors.highlightSquare },
          ];

          return (
            <TapGestureHandler
              key={square.square}
              onHandlerStateChange={({ nativeEvent }) => {
                if (nativeEvent.state === State.END) {
                  handleSquareTap(square.square);
                }
              }}
            >
              <Animated.View style={squareStyle}>
                {/* Legal move indicator */}
                {isLegalMove && (
                  <View
                    style={[
                      styles.legalMoveIndicator,
                      {
                        backgroundColor: piece ? 'transparent' : colors.moveIndicator,
                        borderColor: piece ? colors.captureIndicator : 'transparent',
                        borderWidth: piece ? 3 : 0,
                      },
                    ]}
                  />
                )}

                {/* Chess piece */}
                {piece && square.square !== draggedPiece && (
                  <PanGestureHandler
                    onGestureEvent={dragGestureHandler}
                    onHandlerStateChange={(event) => {
                      if (event.nativeEvent.state === State.BEGAN) {
                        setDraggedPiece(square.square);
                        setSelectedSquare(square.square);
                        setLegalMoves(getLegalMoves(square.square));
                      }
                    }}
                  >
                    <Animated.View style={styles.pieceContainer}>
                      <ChessPiece piece={piece} size={SQUARE_SIZE * 0.8} />
                    </Animated.View>
                  </PanGestureHandler>
                )}
              </Animated.View>
            </TapGestureHandler>
          );
        })}

        {/* Dragged piece */}
        {draggedPiece && (
          <Animated.View style={[styles.draggedPiece, draggedPieceStyle]}>
            <ChessPiece
              piece={getPieceAt(draggedPiece)!}
              size={SQUARE_SIZE * 0.8}
            />
          </Animated.View>
        )}

        {/* Arrow overlay */}
        {arrowFrom && arrowTo && (
          <Svg
            style={styles.arrowOverlay}
            width={BOARD_SIZE}
            height={BOARD_SIZE}
          >
            <Arrow
              from={getSquarePosition(arrowFrom)}
              to={getSquarePosition(arrowTo)}
              color={colors.primary}
            />
          </Svg>
        )}

        {/* Coordinates */}
        {renderCoordinates()}
      </View>
    </GestureHandlerRootView>
  );
}

// Arrow component
interface ArrowProps {
  from: { x: number; y: number };
  to: { x: number; y: number };
  color: string;
}

function Arrow({ from, to, color }: ArrowProps) {
  const startX = from.x + SQUARE_SIZE / 2;
  const startY = from.y + SQUARE_SIZE / 2;
  const endX = to.x + SQUARE_SIZE / 2;
  const endY = to.y + SQUARE_SIZE / 2;

  // Calculate arrow head
  const angle = Math.atan2(endY - startY, endX - startX);
  const arrowLength = 20;
  const arrowAngle = Math.PI / 6;

  const arrowHead1X = endX - arrowLength * Math.cos(angle - arrowAngle);
  const arrowHead1Y = endY - arrowLength * Math.sin(angle - arrowAngle);
  const arrowHead2X = endX - arrowLength * Math.cos(angle + arrowAngle);
  const arrowHead2Y = endY - arrowLength * Math.sin(angle + arrowAngle);

  return (
    <G>
      {/* Arrow line */}
      <Path
        d={`M${startX},${startY} L${endX},${endY}`}
        stroke={color}
        strokeWidth={4}
        strokeOpacity={0.8}
        strokeLinecap="round"
      />

      {/* Arrow head */}
      <Path
        d={`M${endX},${endY} L${arrowHead1X},${arrowHead1Y} M${endX},${endY} L${arrowHead2X},${arrowHead2Y}`}
        stroke={color}
        strokeWidth={4}
        strokeOpacity={0.8}
        strokeLinecap="round"
      />
    </G>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  board: {
    width: BOARD_SIZE,
    height: BOARD_SIZE,
    position: 'relative',
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  square: {
    position: 'absolute',
    width: SQUARE_SIZE,
    height: SQUARE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieceContainer: {
    width: SQUARE_SIZE,
    height: SQUARE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draggedPiece: {
    position: 'absolute',
    width: SQUARE_SIZE,
    height: SQUARE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  legalMoveIndicator: {
    width: SQUARE_SIZE * 0.3,
    height: SQUARE_SIZE * 0.3,
    borderRadius: SQUARE_SIZE * 0.15,
    position: 'absolute',
  },
  arrowOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    pointerEvents: 'none',
  },
  coordinateLabel: {
    position: 'absolute',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
});

// Text component import
import { Text } from 'react-native';