import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, G } from 'react-native-svg';
import { useTheme } from '../contexts/ThemeContext';

export interface ChessPieceProps {
  piece: string; // FEN notation: K, Q, R, B, N, P (white), k, q, r, b, n, p (black)
  size: number;
  style?: any;
}

// SVG path data for chess pieces
const PIECE_PATHS = {
  // White pieces
  K: "M22,10c0-5.52-4.48-10-10-10S2,4.48,2,10c0,1.33,0.26,2.6,0.73,3.76L8,28h16l5.27-14.24C29.74,12.6,30,11.33,30,10z M12,6h8v4h-8V6z M8,14h16v4H8V14z", // King
  Q: "M9,13c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S9,14.1,9,13z M16,9c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S16,10.1,16,9z M23,13c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S23,14.1,23,13z M30,17c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S30,18.1,30,17z M4,17c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S4,18.1,4,17z", // Queen
  R: "M6,28V4h4v6h4V4h4v6h4V4h4v24H6z M10,8v16h12V8H10z", // Rook
  B: "M16,2l-6,10v16h12V12L16,2z M14,8l2-3l2,3v12h-4V8z", // Bishop
  N: "M8,28V4h4l8,12V4h4v24h-4l-8-12v12H8z", // Knight
  P: "M12,6c0-2.2,1.8-4,4-4s4,1.8,4,4s-1.8,4-4,4S12,8.2,12,6z M10,28V12c0-1.1,0.9-2,2-2h8c1.1,0,2,0.9,2,2v16H10z", // Pawn

  // Black pieces (same shapes, different styling)
  k: "M22,10c0-5.52-4.48-10-10-10S2,4.48,2,10c0,1.33,0.26,2.6,0.73,3.76L8,28h16l5.27-14.24C29.74,12.6,30,11.33,30,10z M12,6h8v4h-8V6z M8,14h16v4H8V14z",
  q: "M9,13c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S9,14.1,9,13z M16,9c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S16,10.1,16,9z M23,13c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S23,14.1,23,13z M30,17c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S30,18.1,30,17z M4,17c0-1.1-0.9-2-2-2s-2,0.9-2,2c0,1.1,0.9,2,2,2S4,18.1,4,17z",
  r: "M6,28V4h4v6h4V4h4v6h4V4h4v24H6z M10,8v16h12V8H10z",
  b: "M16,2l-6,10v16h12V12L16,2z M14,8l2-3l2,3v12h-4V8z",
  n: "M8,28V4h4l8,12V4h4v24h-4l-8-12v12H8z",
  p: "M12,6c0-2.2,1.8-4,4-4s4,1.8,4,4s-1.8,4-4,4S12,8.2,12,6z M10,28V12c0-1.1,0.9-2,2-2h8c1.1,0,2,0.9,2,2v16H10z",
};

// Unicode chess piece symbols as fallback
const UNICODE_PIECES = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

// Simplified SVG paths for better mobile rendering
const SIMPLE_PIECE_PATHS = {
  // White King
  K: "M16 2L14 4H10L8 6V8L6 10V28H26V10L24 8V6L22 4H18L16 2Z M12 8H20V12H12V8Z M10 16H22V20H10V16Z",

  // White Queen
  Q: "M16 2L14 6L12 4L10 8L8 6L6 10L4 14L6 28H26L28 14L26 10L24 6L22 8L20 4L18 6L16 2Z",

  // White Rook
  R: "M6 4V8H10V6H14V8H18V6H22V8H26V4H28V28H4V4H6Z M8 12V26H24V12H8Z",

  // White Bishop
  B: "M16 2L8 12V28H24V12L16 2Z M16 6L20 12V24H12V12L16 6Z",

  // White Knight
  N: "M8 4V28H12V20L16 16L20 20V28H24V4L20 8L16 12L12 8L8 4Z",

  // White Pawn
  P: "M16 4C14.9 4 14 4.9 14 6S14.9 8 16 8S18 7.1 18 6S17.1 4 16 4Z M12 10V28H20V10H12Z",

  // Black pieces use same paths
  k: "M16 2L14 4H10L8 6V8L6 10V28H26V10L24 8V6L22 4H18L16 2Z M12 8H20V12H12V8Z M10 16H22V20H10V16Z",
  q: "M16 2L14 6L12 4L10 8L8 6L6 10L4 14L6 28H26L28 14L26 10L24 6L22 8L20 4L18 6L16 2Z",
  r: "M6 4V8H10V6H14V8H18V6H22V8H26V4H28V28H4V4H6Z M8 12V26H24V12H8Z",
  b: "M16 2L8 12V28H24V12L16 2Z M16 6L20 12V24H12V12L16 6Z",
  n: "M8 4V28H12V20L16 16L20 20V28H24V4L20 8L16 12L12 8L8 4Z",
  p: "M16 4C14.9 4 14 4.9 14 6S14.9 8 16 8S18 7.1 18 6S17.1 4 16 4Z M12 10V28H20V10H12Z",
};

export function ChessPiece({ piece, size, style }: ChessPieceProps) {
  const { colors, isDark } = useTheme();

  if (!piece || !SIMPLE_PIECE_PATHS[piece as keyof typeof SIMPLE_PIECE_PATHS]) {
    return null;
  }

  const isWhite = piece === piece.toUpperCase();
  const path = SIMPLE_PIECE_PATHS[piece as keyof typeof SIMPLE_PIECE_PATHS];

  // Color scheme for pieces
  const pieceColors = {
    white: {
      fill: '#FFFFFF',
      stroke: '#000000',
      strokeWidth: 0.5,
    },
    black: {
      fill: '#000000',
      stroke: '#FFFFFF',
      strokeWidth: 0.5,
    },
  };

  const colorScheme = isWhite ? pieceColors.white : pieceColors.black;

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        style={styles.svg}
      >
        <G>
          <Path
            d={path}
            fill={colorScheme.fill}
            stroke={colorScheme.stroke}
            strokeWidth={colorScheme.strokeWidth}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Add inner shadow/highlight for 3D effect */}
          <Path
            d={path}
            fill="none"
            stroke={isWhite ? '#E0E0E0' : '#404040'}
            strokeWidth={0.3}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={0.6}
          />
        </G>
      </Svg>

      {/* Fallback to Unicode symbol if SVG fails */}
      <View style={styles.fallback}>
        <Text
          style={[
            styles.unicodePiece,
            {
              fontSize: size * 0.8,
              color: isWhite ? '#FFFFFF' : '#000000',
            },
          ]}
        >
          {UNICODE_PIECES[piece as keyof typeof UNICODE_PIECES]}
        </Text>
      </View>
    </View>
  );
}

// Enhanced ChessPiece with animations and effects
export function AnimatedChessPiece({ piece, size, style, isSelected, isMoving }: ChessPieceProps & {
  isSelected?: boolean;
  isMoving?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        { width: size, height: size },
        isSelected && {
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.8,
          shadowRadius: 8,
          elevation: 8,
        },
        isMoving && {
          transform: [{ scale: 1.1 }],
        },
        style,
      ]}
    >
      <ChessPiece piece={piece} size={size} />

      {/* Selection indicator */}
      {isSelected && (
        <View
          style={[
            styles.selectionIndicator,
            {
              borderColor: colors.primary,
              width: size + 4,
              height: size + 4,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  fallback: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0, // Only show if SVG fails to render
  },
  unicodePiece: {
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  selectionIndicator: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 4,
    top: -2,
    left: -2,
  },
});

// Text component import
import { Text } from 'react-native';