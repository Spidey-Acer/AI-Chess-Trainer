import React, { useRef, useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Platform,
  Vibration,
  Alert,
} from 'react-native';
import {
  PanGestureHandler,
  TapGestureHandler,
  LongPressGestureHandler,
  State,
  PanGestureHandlerGestureEvent,
  TapGestureHandlerGestureEvent,
  LongPressGestureHandlerGestureEvent,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  useAnimatedGestureHandler,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Chess, Square, Move } from 'chess.js';
import { Canvas, Path, Skia, Text as SkiaText, useFont } from '@shopify/react-native-skia';

const WINDOW = Dimensions.get('window');
const BOARD_SIZE = Math.min(WINDOW.width - 32, WINDOW.height * 0.6);
const SQUARE_SIZE = BOARD_SIZE / 8;

interface MobileChessBoardProps {
  fen: string;
  orientation?: 'white' | 'black';
  onMove?: (move: Move) => void;
  allowMoves?: boolean;
  showCoordinates?: boolean;
  showLegalMoves?: boolean;
  highlightLastMove?: boolean;
  animation?: boolean;
  soundEnabled?: boolean;
  hapticEnabled?: boolean;
  analysis?: {
    bestMove?: string;
    evaluation?: number;
    arrows?: Array<{ from: string; to: string; color: string }>;
    highlights?: Array<{ square: string; color: string }>;
  };
}

interface PieceProps {
  piece: string;
  square: string;
  position: { x: number; y: number };
  isDragging?: boolean;
  onDragStart?: () => void;
  onDragEnd?: (toSquare: string) => void;
}

const PIECE_UNICODE: Record<string, string> = {
  'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
  'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟',
};

const ChessPiece: React.FC<PieceProps> = ({
  piece,
  square,
  position,
  isDragging,
  onDragStart,
  onDragEnd,
}) => {
  const translateX = useSharedValue(position.x);
  const translateY = useSharedValue(position.y);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const zIndex = useSharedValue(0);

  useEffect(() => {
    if (!isDragging) {
      translateX.value = withSpring(position.x);
      translateY.value = withSpring(position.y);
      scale.value = withSpring(1);
      opacity.value = withTiming(1);
      zIndex.value = 0;
    }
  }, [position.x, position.y, isDragging]);

  const gestureHandler = useAnimatedGestureHandler<PanGestureHandlerGestureEvent>({
    onStart: (_, ctx: any) => {
      ctx.startX = translateX.value;
      ctx.startY = translateY.value;
      scale.value = withSpring(1.2);
      opacity.value = withTiming(0.8);
      zIndex.value = 1000;

      if (onDragStart) {
        runOnJS(onDragStart)();
      }

      // Haptic feedback
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
    },
    onActive: (event) => {
      translateX.value = event.translationX + (ctx.startX || 0);
      translateY.value = event.translationY + (ctx.startY || 0);
    },
    onEnd: () => {
      // Calculate drop square
      const col = Math.floor((translateX.value + SQUARE_SIZE / 2) / SQUARE_SIZE);
      const row = Math.floor((translateY.value + SQUARE_SIZE / 2) / SQUARE_SIZE);
      const toSquare = `${String.fromCharCode(97 + col)}${8 - row}`;

      if (onDragEnd) {
        runOnJS(onDragEnd)(toSquare);
      }

      // Snap to final position or return to original
      translateX.value = withSpring(position.x);
      translateY.value = withSpring(position.y);
      scale.value = withSpring(1);
      opacity.value = withTiming(1);
      zIndex.value = 0;

      // Haptic feedback
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
    },
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
    zIndex: zIndex.value,
  }));

  return (
    <PanGestureHandler onGestureEvent={gestureHandler}>
      <Animated.View style={[styles.piece, animatedStyle]}>
        <Animated.Text style={styles.pieceText}>
          {PIECE_UNICODE[piece]}
        </Animated.Text>
      </Animated.View>
    </PanGestureHandler>
  );
};

export const MobileChessBoard: React.FC<MobileChessBoardProps> = ({
  fen,
  orientation = 'white',
  onMove,
  allowMoves = true,
  showCoordinates = true,
  showLegalMoves = true,
  highlightLastMove = true,
  animation = true,
  soundEnabled = true,
  hapticEnabled = true,
  analysis,
}) => {
  const [chess] = useState(() => new Chess());
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [boardPosition, setBoardPosition] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      chess.load(fen);
      updateBoardPosition();
    } catch (error) {
      console.error('Invalid FEN:', error);
    }
  }, [fen]);

  const updateBoardPosition = () => {
    const position: Record<string, string> = {};
    const board = chess.board();

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece) {
          const square = `${String.fromCharCode(97 + col)}${8 - row}` as Square;
          position[square] = piece.type.toUpperCase();
          if (piece.color === 'b') {
            position[square] = position[square].toLowerCase();
          }
        }
      }
    }

    setBoardPosition(position);
  };

  const getSquarePosition = (square: string): { x: number; y: number } => {
    const col = square.charCodeAt(0) - 97;
    const row = 8 - parseInt(square[1]);

    if (orientation === 'black') {
      return {
        x: (7 - col) * SQUARE_SIZE,
        y: (7 - row) * SQUARE_SIZE,
      };
    }

    return {
      x: col * SQUARE_SIZE,
      y: row * SQUARE_SIZE,
    };
  };

  const handleSquareTap = useCallback((square: string) => {
    if (!allowMoves) return;

    if (selectedSquare) {
      // Try to make a move
      const move = makeMove(selectedSquare, square);
      if (move) {
        setSelectedSquare(null);
        setLegalMoves([]);
      } else {
        // Select new square
        selectSquare(square);
      }
    } else {
      // Select square
      selectSquare(square);
    }
  }, [selectedSquare, allowMoves]);

  const selectSquare = (square: string) => {
    const piece = chess.get(square as Square);

    if (piece && piece.color === chess.turn()) {
      setSelectedSquare(square);

      // Get legal moves for this piece
      const moves = chess.moves({ square: square as Square, verbose: true });
      setLegalMoves(moves.map(m => m.to));

      if (hapticEnabled) {
        Haptics.selectionAsync();
      }
    }
  };

  const makeMove = (from: string, to: string): Move | null => {
    try {
      const move = chess.move({
        from: from as Square,
        to: to as Square,
        promotion: 'q', // Always promote to queen for simplicity
      });

      if (move) {
        setLastMove({ from, to });
        updateBoardPosition();

        if (onMove) {
          onMove(move);
        }

        // Sound and haptic feedback
        if (soundEnabled) {
          // Play move sound
          playMoveSound(move.captured ? 'capture' : 'move');
        }

        if (hapticEnabled) {
          Haptics.notificationAsync(
            move.captured
              ? Haptics.NotificationFeedbackType.Success
              : Haptics.NotificationFeedbackType.Warning
          );
        }

        // Check for game end
        if (chess.isCheckmate()) {
          Alert.alert('Checkmate!', `${chess.turn() === 'w' ? 'Black' : 'White'} wins!`);
        } else if (chess.isDraw()) {
          Alert.alert('Draw!', 'The game has ended in a draw.');
        } else if (chess.isCheck()) {
          if (hapticEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          }
        }

        return move;
      }
    } catch (error) {
      console.error('Invalid move:', error);
    }

    return null;
  };

  const playMoveSound = (type: 'move' | 'capture') => {
    // Implement sound playback using expo-av
    // This is a placeholder for the actual implementation
  };

  const renderBoard = () => {
    const squares = [];

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const isLight = (row + col) % 2 === 0;
        const square = orientation === 'white'
          ? `${String.fromCharCode(97 + col)}${8 - row}`
          : `${String.fromCharCode(97 + (7 - col))}${row + 1}`;

        const isSelected = selectedSquare === square;
        const isLegalMove = legalMoves.includes(square);
        const isLastMoveSquare = lastMove && (lastMove.from === square || lastMove.to === square);

        squares.push(
          <TapGestureHandler
            key={square}
            onHandlerStateChange={(event: TapGestureHandlerGestureEvent) => {
              if (event.nativeEvent.state === State.END) {
                handleSquareTap(square);
              }
            }}
          >
            <View
              style={[
                styles.square,
                {
                  backgroundColor: isLight ? '#f0d9b5' : '#b58863',
                  left: col * SQUARE_SIZE,
                  top: row * SQUARE_SIZE,
                },
                isSelected && styles.selectedSquare,
                isLastMoveSquare && highlightLastMove && styles.lastMoveSquare,
              ]}
            >
              {isLegalMove && showLegalMoves && (
                <View
                  style={[
                    styles.legalMoveIndicator,
                    boardPosition[square] && styles.legalMoveCaptureIndicator,
                  ]}
                />
              )}

              {showCoordinates && col === 0 && (
                <Animated.Text style={[styles.coordinate, styles.rankCoordinate]}>
                  {orientation === 'white' ? 8 - row : row + 1}
                </Animated.Text>
              )}

              {showCoordinates && row === 7 && (
                <Animated.Text style={[styles.coordinate, styles.fileCoordinate]}>
                  {orientation === 'white'
                    ? String.fromCharCode(97 + col)
                    : String.fromCharCode(97 + (7 - col))}
                </Animated.Text>
              )}
            </View>
          </TapGestureHandler>
        );
      }
    }

    return squares;
  };

  const renderPieces = () => {
    return Object.entries(boardPosition).map(([square, piece]) => (
      <ChessPiece
        key={`${square}-${piece}`}
        piece={piece}
        square={square}
        position={getSquarePosition(square)}
        onDragEnd={(toSquare) => makeMove(square, toSquare)}
      />
    ));
  };

  const renderAnalysisOverlay = () => {
    if (!analysis) return null;

    // Render arrows, highlights, and evaluation using Canvas
    return (
      <Canvas style={StyleSheet.absoluteFillObject}>
        {/* Render analysis arrows and highlights */}
      </Canvas>
    );
  };

  return (
    <View style={[styles.container, { width: BOARD_SIZE, height: BOARD_SIZE }]}>
      <View style={styles.board}>
        {renderBoard()}
        {renderPieces()}
        {renderAnalysisOverlay()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  board: {
    width: '100%',
    height: '100%',
    backgroundColor: '#fff',
  },
  square: {
    position: 'absolute',
    width: SQUARE_SIZE,
    height: SQUARE_SIZE,
  },
  selectedSquare: {
    backgroundColor: '#7cb342',
  },
  lastMoveSquare: {
    backgroundColor: '#cdd26a',
  },
  piece: {
    position: 'absolute',
    width: SQUARE_SIZE,
    height: SQUARE_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pieceText: {
    fontSize: SQUARE_SIZE * 0.7,
    color: '#000',
    textShadowColor: '#fff',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  legalMoveIndicator: {
    position: 'absolute',
    width: SQUARE_SIZE * 0.3,
    height: SQUARE_SIZE * 0.3,
    borderRadius: SQUARE_SIZE * 0.15,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    top: '35%',
    left: '35%',
  },
  legalMoveCaptureIndicator: {
    width: SQUARE_SIZE * 0.8,
    height: SQUARE_SIZE * 0.8,
    borderRadius: SQUARE_SIZE * 0.4,
    backgroundColor: 'rgba(255, 0, 0, 0.3)',
    top: '10%',
    left: '10%',
  },
  coordinate: {
    position: 'absolute',
    fontSize: 10,
    color: '#666',
    fontWeight: 'bold',
  },
  rankCoordinate: {
    top: 2,
    left: 2,
  },
  fileCoordinate: {
    bottom: 2,
    right: 2,
  },
});