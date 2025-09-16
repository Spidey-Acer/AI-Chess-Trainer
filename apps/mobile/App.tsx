import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from 'react-query';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import * as Notifications from 'expo-notifications';
import * as LocalAuthentication from 'expo-local-authentication';
import { enableScreens } from 'react-native-screens';

import { DatabaseProvider } from './src/database/DatabaseProvider';
import { AuthProvider } from './src/contexts/AuthContext';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { ChessEngineProvider } from './src/contexts/ChessEngineContext';
import { OfflineManager } from './src/services/OfflineManager';
import { PerformanceMonitor } from './src/services/PerformanceMonitor';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { useAppState } from './src/hooks/useAppState';
import { useNetworkStatus } from './src/hooks/useNetworkStatus';
import { initializeSentry } from './src/services/monitoring';

// Enable screens optimization
enableScreens();

// Keep splash screen visible while loading
SplashScreen.preventAutoHideAsync();

// Initialize monitoring
initializeSentry();

// Initialize query client with offline support
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
    },
    mutations: {
      retry: 1,
    },
  },
});

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function App() {
  const [appIsReady, setAppIsReady] = React.useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // Load fonts
        await Font.loadAsync({
          'Inter-Regular': require('./assets/fonts/Inter-Regular.ttf'),
          'Inter-Medium': require('./assets/fonts/Inter-Medium.ttf'),
          'Inter-Bold': require('./assets/fonts/Inter-Bold.ttf'),
          'JetBrainsMono': require('./assets/fonts/JetBrainsMono-Regular.ttf'),
        });

        // Initialize offline manager
        await OfflineManager.initialize();

        // Check biometric authentication availability
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (hasHardware && isEnrolled) {
          // Store biometric availability for later use
          global.biometricAvailable = true;
        }

        // Request notification permissions
        const { status } = await Notifications.requestPermissionsAsync();
        if (status === 'granted') {
          const token = await Notifications.getExpoPushTokenAsync();
          console.log('Push token:', token);
          // Store token for later use
          global.pushToken = token.data;
        }

        // Initialize performance monitoring
        PerformanceMonitor.initialize();

        // Artificial delay to show splash screen (remove in production)
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (e) {
        console.warn('Error during app initialization:', e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  const onLayoutRootView = React.useCallback(async () => {
    if (appIsReady) {
      await SplashScreen.hideAsync();
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <DatabaseProvider>
              <ThemeProvider>
                <AuthProvider>
                  <ChessEngineProvider>
                    <NavigationContainer
                      linking={{
                        prefixes: ['chessmind://', 'https://chessmind.ai'],
                        config: {
                          screens: {
                            Home: '',
                            Game: 'game/:id',
                            Puzzle: 'puzzle/:id',
                            Profile: 'profile/:userId',
                            Tournament: 'tournament/:id',
                          },
                        },
                      }}
                    >
                      <RootNavigator />
                      <StatusBar style="auto" />
                    </NavigationContainer>
                  </ChessEngineProvider>
                </AuthProvider>
              </ThemeProvider>
            </DatabaseProvider>
          </QueryClientProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}