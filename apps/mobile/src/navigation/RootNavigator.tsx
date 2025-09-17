import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Platform } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { LoadingScreen } from '../components/LoadingScreen';

// Auth Screens
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { OnboardingScreen } from '../screens/auth/OnboardingScreen';
import { BiometricSetupScreen } from '../screens/auth/BiometricSetupScreen';

// Main Screens
import { HomeScreen } from '../screens/home/HomeScreen';
import { TrainingScreen } from '../screens/training/TrainingScreen';
import { GameScreen } from '../screens/game/GameScreen';
import { AnalysisScreen } from '../screens/analysis/AnalysisScreen';
import { PuzzleScreen } from '../screens/puzzle/PuzzleScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { TournamentScreen } from '../screens/tournament/TournamentScreen';
import { CoachingScreen } from '../screens/coaching/CoachingScreen';

// Navigation Types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Onboarding: undefined;
  BiometricSetup: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Training: undefined;
  Games: undefined;
  Analysis: undefined;
  Profile: undefined;
};

export type AppDrawerParamList = {
  MainTabs: undefined;
  Settings: undefined;
  Tournament: undefined;
  Coaching: undefined;
  Community: undefined;
};

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainTab = createBottomTabNavigator<MainTabParamList>();
const AppDrawer = createDrawerNavigator<AppDrawerParamList>();

function AuthNavigator() {
  const { colors } = useTheme();

  return (
    <AuthStack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTintColor: colors.onSurface,
        headerTitleStyle: {
          fontFamily: 'Inter-SemiBold',
        },
      }}
    >
      <AuthStack.Screen
        name="Login"
        component={LoginScreen}
        options={{ title: 'Sign In' }}
      />
      <AuthStack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ title: 'Create Account' }}
      />
    </AuthStack.Navigator>
  );
}

function MainTabNavigator() {
  const { colors } = useTheme();

  return (
    <MainTab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.outline,
          paddingBottom: Platform.OS === 'ios' ? 25 : 5,
          height: Platform.OS === 'ios' ? 85 : 65,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarLabelStyle: {
          fontFamily: 'Inter-Medium',
          fontSize: 12,
        },
      }}
    >
      <MainTab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="home" color={color} size={size} />
          ),
        }}
      />
      <MainTab.Screen
        name="Training"
        component={TrainingScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="school" color={color} size={size} />
          ),
        }}
      />
      <MainTab.Screen
        name="Games"
        component={GameScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="chess-pawn" color={color} size={size} />
          ),
        }}
      />
      <MainTab.Screen
        name="Analysis"
        component={AnalysisScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="chart-line" color={color} size={size} />
          ),
        }}
      />
      <MainTab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="account" color={color} size={size} />
          ),
        }}
      />
    </MainTab.Navigator>
  );
}

function AppDrawerNavigator() {
  const { colors } = useTheme();

  return (
    <AppDrawer.Navigator
      screenOptions={{
        headerShown: false,
        drawerStyle: {
          backgroundColor: colors.surface,
          width: 280,
        },
        drawerActiveTintColor: colors.primary,
        drawerInactiveTintColor: colors.onSurfaceVariant,
        drawerLabelStyle: {
          fontFamily: 'Inter-Medium',
        },
      }}
    >
      <AppDrawer.Screen
        name="MainTabs"
        component={MainTabNavigator}
        options={{
          drawerLabel: 'Home',
          drawerIcon: ({ color }) => (
            <Icon name="home" color={color} size={24} />
          ),
        }}
      />
      <AppDrawer.Screen
        name="Tournament"
        component={TournamentScreen}
        options={{
          drawerLabel: 'Tournaments',
          drawerIcon: ({ color }) => (
            <Icon name="trophy" color={color} size={24} />
          ),
        }}
      />
      <AppDrawer.Screen
        name="Coaching"
        component={CoachingScreen}
        options={{
          drawerLabel: 'AI Coach',
          drawerIcon: ({ color }) => (
            <Icon name="robot" color={color} size={24} />
          ),
        }}
      />
      <AppDrawer.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          drawerLabel: 'Settings',
          drawerIcon: ({ color }) => (
            <Icon name="cog" color={color} size={24} />
          ),
        }}
      />
    </AppDrawer.Navigator>
  );
}

export function RootNavigator() {
  const { user, isLoading, isFirstLaunch, needsBiometricSetup } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {isFirstLaunch ? (
        <RootStack.Screen name="Onboarding" component={OnboardingScreen} />
      ) : needsBiometricSetup ? (
        <RootStack.Screen name="BiometricSetup" component={BiometricSetupScreen} />
      ) : user ? (
        <RootStack.Screen name="Main" component={AppDrawerNavigator} />
      ) : (
        <RootStack.Screen name="Auth" component={AuthNavigator} />
      )}
    </RootStack.Navigator>
  );
}