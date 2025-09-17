import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ThemeColors {
  primary: string;
  primaryVariant: string;
  secondary: string;
  secondaryVariant: string;
  background: string;
  surface: string;
  surfaceVariant: string;
  error: string;
  errorContainer: string;
  warning: string;
  success: string;
  info: string;
  onPrimary: string;
  onSecondary: string;
  onBackground: string;
  onSurface: string;
  onSurfaceVariant: string;
  onError: string;
  outline: string;
  outlineVariant: string;
  shadow: string;
  scrim: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  // Chess-specific colors
  lightSquare: string;
  darkSquare: string;
  selectedSquare: string;
  highlightSquare: string;
  checkSquare: string;
  moveIndicator: string;
  captureIndicator: string;
}

export interface Theme {
  colors: ThemeColors;
  typography: {
    h1: TextStyle;
    h2: TextStyle;
    h3: TextStyle;
    h4: TextStyle;
    h5: TextStyle;
    h6: TextStyle;
    subtitle1: TextStyle;
    subtitle2: TextStyle;
    body1: TextStyle;
    body2: TextStyle;
    button: TextStyle;
    caption: TextStyle;
    overline: TextStyle;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  borderRadius: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    round: number;
  };
  elevation: {
    none: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
}

const lightTheme: Theme = {
  colors: {
    primary: '#2563eb',
    primaryVariant: '#1d4ed8',
    secondary: '#7c3aed',
    secondaryVariant: '#6d28d9',
    background: '#ffffff',
    surface: '#f8fafc',
    surfaceVariant: '#f1f5f9',
    error: '#dc2626',
    errorContainer: '#fecaca',
    warning: '#f59e0b',
    success: '#059669',
    info: '#0ea5e9',
    onPrimary: '#ffffff',
    onSecondary: '#ffffff',
    onBackground: '#0f172a',
    onSurface: '#1e293b',
    onSurfaceVariant: '#64748b',
    onError: '#ffffff',
    outline: '#e2e8f0',
    outlineVariant: '#cbd5e1',
    shadow: '#000000',
    scrim: '#000000',
    inverseSurface: '#1e293b',
    inverseOnSurface: '#f1f5f9',
    inversePrimary: '#60a5fa',
    // Chess-specific colors
    lightSquare: '#f0d9b5',
    darkSquare: '#b58863',
    selectedSquare: '#f7dc6f',
    highlightSquare: '#bbf7d0',
    checkSquare: '#fca5a5',
    moveIndicator: '#3b82f6',
    captureIndicator: '#ef4444',
  },
  typography: {
    h1: { fontSize: 32, fontWeight: 'bold', fontFamily: 'Inter-Bold', lineHeight: 40 },
    h2: { fontSize: 28, fontWeight: 'bold', fontFamily: 'Inter-Bold', lineHeight: 36 },
    h3: { fontSize: 24, fontWeight: '600', fontFamily: 'Inter-SemiBold', lineHeight: 32 },
    h4: { fontSize: 20, fontWeight: '600', fontFamily: 'Inter-SemiBold', lineHeight: 28 },
    h5: { fontSize: 18, fontWeight: '600', fontFamily: 'Inter-SemiBold', lineHeight: 26 },
    h6: { fontSize: 16, fontWeight: '600', fontFamily: 'Inter-SemiBold', lineHeight: 24 },
    subtitle1: { fontSize: 16, fontWeight: '500', fontFamily: 'Inter-Medium', lineHeight: 24 },
    subtitle2: { fontSize: 14, fontWeight: '500', fontFamily: 'Inter-Medium', lineHeight: 22 },
    body1: { fontSize: 16, fontWeight: 'normal', fontFamily: 'Inter-Regular', lineHeight: 24 },
    body2: { fontSize: 14, fontWeight: 'normal', fontFamily: 'Inter-Regular', lineHeight: 20 },
    button: { fontSize: 14, fontWeight: '500', fontFamily: 'Inter-Medium', lineHeight: 20 },
    caption: { fontSize: 12, fontWeight: 'normal', fontFamily: 'Inter-Regular', lineHeight: 16 },
    overline: { fontSize: 10, fontWeight: '500', fontFamily: 'Inter-Medium', lineHeight: 16, letterSpacing: 1.5 },
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    xs: 2,
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    round: 999,
  },
  elevation: {
    none: 0,
    sm: 1,
    md: 3,
    lg: 8,
    xl: 12,
  },
};

const darkTheme: Theme = {
  ...lightTheme,
  colors: {
    primary: '#3b82f6',
    primaryVariant: '#2563eb',
    secondary: '#8b5cf6',
    secondaryVariant: '#7c3aed',
    background: '#0f172a',
    surface: '#1e293b',
    surfaceVariant: '#334155',
    error: '#ef4444',
    errorContainer: '#7f1d1d',
    warning: '#f59e0b',
    success: '#10b981',
    info: '#0ea5e9',
    onPrimary: '#ffffff',
    onSecondary: '#ffffff',
    onBackground: '#f1f5f9',
    onSurface: '#e2e8f0',
    onSurfaceVariant: '#94a3b8',
    onError: '#ffffff',
    outline: '#475569',
    outlineVariant: '#64748b',
    shadow: '#000000',
    scrim: '#000000',
    inverseSurface: '#e2e8f0',
    inverseOnSurface: '#334155',
    inversePrimary: '#1d4ed8',
    // Chess-specific colors
    lightSquare: '#4a5568',
    darkSquare: '#2d3748',
    selectedSquare: '#d69e2e',
    highlightSquare: '#48bb78',
    checkSquare: '#f56565',
    moveIndicator: '#4299e1',
    captureIndicator: '#f56565',
  },
};

export type ThemeMode = 'light' | 'dark' | 'auto';

interface ThemeContextValue {
  theme: Theme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  colors: ThemeColors;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const THEME_STORAGE_KEY = '@chessmind/theme_mode';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('auto');
  const [isLoaded, setIsLoaded] = useState(false);

  // Determine the actual theme to use
  const isDark = themeMode === 'dark' || (themeMode === 'auto' && systemColorScheme === 'dark');
  const theme = isDark ? darkTheme : lightTheme;

  // Load theme preference from storage
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme && ['light', 'dark', 'auto'].includes(savedTheme)) {
          setThemeModeState(savedTheme as ThemeMode);
        }
      } catch (error) {
        console.warn('Failed to load theme preference:', error);
      } finally {
        setIsLoaded(true);
      }
    };

    loadTheme();
  }, []);

  // Save theme preference to storage
  const setThemeMode = async (mode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      setThemeModeState(mode);
    } catch (error) {
      console.warn('Failed to save theme preference:', error);
    }
  };

  const value: ThemeContextValue = {
    theme,
    themeMode,
    setThemeMode,
    colors: theme.colors,
    isDark,
  };

  // Don't render until theme is loaded
  if (!isLoaded) {
    return null;
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// TypeScript interface for text styles
interface TextStyle {
  fontSize: number;
  fontWeight: string;
  fontFamily: string;
  lineHeight: number;
  letterSpacing?: number;
}