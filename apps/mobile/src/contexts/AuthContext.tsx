import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { AuthService } from '@chessmind/auth';

export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  rating: number;
  title?: string;
  country?: string;
  isVerified: boolean;
  isPremium: boolean;
  subscription?: {
    type: 'free' | 'premium' | 'pro' | 'enterprise';
    expiresAt?: string;
  };
  preferences: {
    theme: 'light' | 'dark' | 'auto';
    language: string;
    notifications: {
      push: boolean;
      email: boolean;
      gameInvites: boolean;
      tournamentReminders: boolean;
    };
    privacy: {
      showRating: boolean;
      showActivity: boolean;
      allowFriendRequests: boolean;
    };
    gameplay: {
      autoQueen: boolean;
      premoves: boolean;
      highlightMoves: boolean;
      soundEnabled: boolean;
      hapticFeedback: boolean;
    };
  };
  stats: {
    gamesPlayed: number;
    wins: number;
    losses: number;
    draws: number;
    puzzlesSolved: number;
    studyTime: number;
    streak: number;
  };
  createdAt: string;
  lastActive: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isFirstLaunch: boolean;
  needsBiometricSetup: boolean;
  biometricEnabled: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: SignUpData) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  enableBiometric: () => Promise<void>;
  disableBiometric: () => Promise<void>;
  authenticateWithBiometric: () => Promise<boolean>;
  refreshUser: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

export interface SignUpData {
  email: string;
  password: string;
  username: string;
  firstName: string;
  lastName: string;
  country?: string;
  acceptTerms: boolean;
  allowMarketing: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Storage keys
const STORAGE_KEYS = {
  USER: '@chessmind/user',
  ACCESS_TOKEN: '@chessmind/access_token',
  REFRESH_TOKEN: '@chessmind/refresh_token',
  FIRST_LAUNCH: '@chessmind/first_launch',
  BIOMETRIC_ENABLED: '@chessmind/biometric_enabled',
} as const;

// Secure storage keys
const SECURE_KEYS = {
  BIOMETRIC_TOKEN: 'chessmind_biometric_token',
} as const;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  const isAuthenticated = !!user;
  const needsBiometricSetup = isAuthenticated && !biometricEnabled &&
    global.biometricAvailable && !isFirstLaunch;

  // Initialize auth state
  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setIsLoading(true);

      // Check if this is the first launch
      const firstLaunch = await AsyncStorage.getItem(STORAGE_KEYS.FIRST_LAUNCH);
      if (firstLaunch === null) {
        setIsFirstLaunch(true);
        await AsyncStorage.setItem(STORAGE_KEYS.FIRST_LAUNCH, 'false');
        setIsLoading(false);
        return;
      }

      // Check biometric settings
      const biometricEnabledStr = await AsyncStorage.getItem(STORAGE_KEYS.BIOMETRIC_ENABLED);
      setBiometricEnabled(biometricEnabledStr === 'true');

      // Try to restore user session
      const accessToken = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      const storedUser = await AsyncStorage.getItem(STORAGE_KEYS.USER);

      if (accessToken && storedUser) {
        try {
          // Validate token and refresh user data
          AuthService.setAuthToken(accessToken);
          const userData = await AuthService.getCurrentUser();
          setUser(userData);
        } catch (error) {
          // Token is invalid, clear stored data
          await clearAuthData();
        }
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const clearAuthData = async () => {
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_KEYS.USER),
      AsyncStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN),
      AsyncStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),
      SecureStore.deleteItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN),
    ]);
    AuthService.clearAuthToken();
    setUser(null);
  };

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const authResult = await AuthService.signIn(email, password);

      // Store tokens and user data
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, authResult.accessToken),
        AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, authResult.refreshToken),
        AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(authResult.user)),
      ]);

      AuthService.setAuthToken(authResult.accessToken);
      setUser(authResult.user);
    } catch (error) {
      console.error('Sign in failed:', error);
      throw error;
    }
  }, []);

  const signUp = useCallback(async (data: SignUpData) => {
    try {
      const authResult = await AuthService.signUp(data);

      // Store tokens and user data
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, authResult.accessToken),
        AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, authResult.refreshToken),
        AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(authResult.user)),
      ]);

      AuthService.setAuthToken(authResult.accessToken);
      setUser(authResult.user);
    } catch (error) {
      console.error('Sign up failed:', error);
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await AuthService.signOut();
    } catch (error) {
      console.error('Sign out failed:', error);
    } finally {
      await clearAuthData();
      setBiometricEnabled(false);
      await AsyncStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'false');
    }
  }, []);

  const updateUser = useCallback(async (updates: Partial<User>) => {
    if (!user) return;

    try {
      const updatedUser = await AuthService.updateUser(updates);
      setUser(updatedUser);
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
    } catch (error) {
      console.error('User update failed:', error);
      throw error;
    }
  }, [user]);

  const resetPassword = useCallback(async (email: string) => {
    try {
      await AuthService.resetPassword(email);
    } catch (error) {
      console.error('Password reset failed:', error);
      throw error;
    }
  }, []);

  const enableBiometric = useCallback(async () => {
    try {
      // Check if biometric hardware is available
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        throw new Error('Biometric authentication not available');
      }

      // Authenticate with biometric
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable biometric authentication',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use password',
      });

      if (!result.success) {
        throw new Error('Biometric authentication failed');
      }

      // Generate and store biometric token
      const biometricToken = await AuthService.generateBiometricToken();
      await SecureStore.setItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN, biometricToken);
      await AsyncStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'true');

      setBiometricEnabled(true);
    } catch (error) {
      console.error('Enable biometric failed:', error);
      throw error;
    }
  }, []);

  const disableBiometric = useCallback(async () => {
    try {
      await SecureStore.deleteItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN);
      await AsyncStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'false');
      setBiometricEnabled(false);
    } catch (error) {
      console.error('Disable biometric failed:', error);
      throw error;
    }
  }, []);

  const authenticateWithBiometric = useCallback(async (): Promise<boolean> => {
    try {
      if (!biometricEnabled) {
        return false;
      }

      // Authenticate with biometric
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access ChessMind AI',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use password',
      });

      if (!result.success) {
        return false;
      }

      // Verify biometric token
      const biometricToken = await SecureStore.getItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN);
      if (!biometricToken) {
        await disableBiometric();
        return false;
      }

      const authResult = await AuthService.authenticateWithBiometric(biometricToken);

      // Update tokens and user data
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, authResult.accessToken),
        AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, authResult.refreshToken),
        AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(authResult.user)),
      ]);

      AuthService.setAuthToken(authResult.accessToken);
      setUser(authResult.user);

      return true;
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      return false;
    }
  }, [biometricEnabled, disableBiometric]);

  const refreshUser = useCallback(async () => {
    if (!user) return;

    try {
      const userData = await AuthService.getCurrentUser();
      setUser(userData);
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
    } catch (error) {
      console.error('User refresh failed:', error);
      // If refresh fails, user might need to re-authenticate
      await signOut();
    }
  }, [user, signOut]);

  const deleteAccount = useCallback(async () => {
    try {
      await AuthService.deleteAccount();
      await clearAuthData();
      setBiometricEnabled(false);
      await AsyncStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, 'false');
    } catch (error) {
      console.error('Account deletion failed:', error);
      throw error;
    }
  }, []);

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated,
    isFirstLaunch,
    needsBiometricSetup,
    biometricEnabled,
    signIn,
    signUp,
    signOut,
    updateUser,
    resetPassword,
    enableBiometric,
    disableBiometric,
    authenticateWithBiometric,
    refreshUser,
    deleteAccount,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}