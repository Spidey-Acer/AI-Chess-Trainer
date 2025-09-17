import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, G } from 'react-native-svg';

import { useTheme } from '../contexts/ThemeContext';

const { width, height } = Dimensions.get('window');

export interface LoadingScreenProps {
  message?: string;
  showLogo?: boolean;
  showProgress?: boolean;
  progress?: number;
}

export function LoadingScreen({
  message = 'Loading...',
  showLogo = true,
  showProgress = false,
  progress = 0,
}: LoadingScreenProps) {
  const { colors } = useTheme();

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Continuous rotation for logo
    const startRotation = () => {
      rotateAnim.setValue(0);
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      }).start(() => startRotation());
    };

    if (showLogo) {
      startRotation();
    }
  }, [fadeAnim, scaleAnim, rotateAnim, showLogo]);

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Logo */}
        {showLogo && (
          <Animated.View
            style={[
              styles.logoContainer,
              {
                transform: [{ rotate: rotateInterpolate }],
              },
            ]}
          >
            <ChessLogo size={80} color={colors.primary} />
          </Animated.View>
        )}

        {/* App Name */}
        <Text style={[styles.appName, { color: colors.onSurface }]}>
          ChessMind AI
        </Text>

        {/* Loading Spinner */}
        <View style={styles.spinnerContainer}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={styles.spinner}
          />
        </View>

        {/* Progress Bar */}
        {showProgress && (
          <View style={[styles.progressContainer, { backgroundColor: colors.surfaceVariant }]}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  backgroundColor: colors.primary,
                  width: `${Math.max(0, Math.min(100, progress))}%`,
                },
              ]}
            />
          </View>
        )}

        {/* Loading Message */}
        <Text style={[styles.message, { color: colors.onSurfaceVariant }]}>
          {message}
        </Text>

        {/* Progress Text */}
        {showProgress && (
          <Text style={[styles.progressText, { color: colors.onSurfaceVariant }]}>
            {Math.round(progress)}%
          </Text>
        )}
      </Animated.View>

      {/* Background Pattern */}
      <View style={styles.backgroundPattern}>
        {Array.from({ length: 8 }).map((_, row) =>
          Array.from({ length: 8 }).map((_, col) => (
            <View
              key={`${row}-${col}`}
              style={[
                styles.patternSquare,
                {
                  backgroundColor:
                    (row + col) % 2 === 0
                      ? `${colors.primary}05`
                      : `${colors.secondary}05`,
                },
              ]}
            />
          ))
        )}
      </View>
    </SafeAreaView>
  );
}

// Chess logo component
function ChessLogo({ size, color }: { size: number; color: string }) {
  // Simplified chess piece (king) SVG path
  const kingPath = "M16 2L14 4H10L8 6V8L6 10V28H26V10L24 8V6L22 4H18L16 2Z M12 8H20V12H12V8Z M10 16H22V20H10V16Z";

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <G>
        <Path
          d={kingPath}
          fill={color}
          stroke={color}
          strokeWidth={0.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </G>
    </Svg>
  );
}

// Minimal loading screen variant
export function MinimalLoadingScreen({ message }: { message?: string }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.minimalContainer, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.primary} />
      {message && (
        <Text style={[styles.minimalMessage, { color: colors.onSurfaceVariant }]}>
          {message}
        </Text>
      )}
    </View>
  );
}

// Splash screen variant
export function SplashScreen() {
  const { colors } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={[styles.splashContainer, { backgroundColor: colors.primary }]}>
      <Animated.View
        style={[
          styles.splashContent,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <ChessLogo size={120} color={colors.onPrimary} />
        <Text style={[styles.splashTitle, { color: colors.onPrimary }]}>
          ChessMind AI
        </Text>
        <Text style={[styles.splashSubtitle, { color: `${colors.onPrimary}80` }]}>
          Master the Game
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  logoContainer: {
    marginBottom: 24,
  },
  appName: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    marginBottom: 32,
    textAlign: 'center',
  },
  spinnerContainer: {
    marginBottom: 24,
  },
  spinner: {
    marginBottom: 8,
  },
  progressContainer: {
    width: 200,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  message: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
  },
  backgroundPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    opacity: 0.1,
  },
  patternSquare: {
    width: width / 8,
    height: height / 8,
  },
  minimalContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minimalMessage: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    marginTop: 16,
    textAlign: 'center',
  },
  splashContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashTitle: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    marginTop: 24,
    textAlign: 'center',
  },
  splashSubtitle: {
    fontSize: 18,
    fontFamily: 'Inter-Regular',
    marginTop: 8,
    textAlign: 'center',
  },
});