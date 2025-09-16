import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import * as Camera from 'expo-camera';
import * as FileSystem from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import * as Device from 'expo-device';
import * as Network from 'expo-network';
import * as SecureStore from 'expo-secure-store';
import { Audio } from 'expo-av';
import { Platform, Alert } from 'react-native';

// Background task names
const BACKGROUND_SYNC_TASK = 'chessmind-background-sync';
const PUZZLE_DOWNLOAD_TASK = 'chessmind-puzzle-download';

export class NativeFeatures {
  private static instance: NativeFeatures;
  private audioRecording: Audio.Recording | null = null;
  private speechSynthesisInProgress: boolean = false;

  static getInstance(): NativeFeatures {
    if (!NativeFeatures.instance) {
      NativeFeatures.instance = new NativeFeatures();
    }
    return NativeFeatures.instance;
  }

  // ============================================================================
  // BIOMETRIC AUTHENTICATION
  // ============================================================================

  async authenticateWithBiometrics(reason: string = 'Authenticate to access ChessMind AI'): Promise<boolean> {
    try {
      // Check if device has biometric hardware
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        console.log('No biometric hardware available');
        return false;
      }

      // Check if biometrics are enrolled
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) {
        Alert.alert(
          'Biometrics Not Set Up',
          'Please configure Face ID or Touch ID in your device settings to use this feature.',
        );
        return false;
      }

      // Get supported authentication types
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
      console.log('Supported auth types:', supportedTypes);

      // Perform authentication
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: reason,
        disableDeviceFallback: false,
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use Passcode',
      });

      if (result.success) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return true;
      } else {
        console.log('Authentication failed:', result.error);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return false;
      }
    } catch (error) {
      console.error('Biometric authentication error:', error);
      return false;
    }
  }

  async saveBiometricPreference(enabled: boolean): Promise<void> {
    try {
      await SecureStore.setItemAsync('biometric_enabled', enabled ? 'true' : 'false');
    } catch (error) {
      console.error('Error saving biometric preference:', error);
    }
  }

  async getBiometricPreference(): Promise<boolean> {
    try {
      const value = await SecureStore.getItemAsync('biometric_enabled');
      return value === 'true';
    } catch (error) {
      console.error('Error getting biometric preference:', error);
      return false;
    }
  }

  // ============================================================================
  // HAPTIC FEEDBACK
  // ============================================================================

  async provideHapticFeedback(type: 'move' | 'capture' | 'check' | 'error' | 'success'): Promise<void> {
    try {
      switch (type) {
        case 'move':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'capture':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'check':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
        case 'error':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          break;
        case 'success':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
      }
    } catch (error) {
      console.error('Haptic feedback error:', error);
    }
  }

  async provideSelectionFeedback(): Promise<void> {
    try {
      await Haptics.selectionAsync();
    } catch (error) {
      console.error('Selection feedback error:', error);
    }
  }

  // ============================================================================
  // VOICE & SPEECH
  // ============================================================================

  async startVoiceRecording(): Promise<void> {
    try {
      // Request permissions
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert('Permission Denied', 'Microphone access is required for voice features.');
        return;
      }

      // Configure audio session
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Start recording
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();

      this.audioRecording = recording;
      await this.provideHapticFeedback('success');
    } catch (error) {
      console.error('Voice recording error:', error);
      Alert.alert('Recording Error', 'Failed to start voice recording.');
    }
  }

  async stopVoiceRecording(): Promise<string | null> {
    try {
      if (!this.audioRecording) {
        return null;
      }

      // Stop recording
      await this.audioRecording.stopAndUnloadAsync();
      const uri = this.audioRecording.getURI();
      this.audioRecording = null;

      await this.provideHapticFeedback('success');

      // Process audio for speech-to-text
      if (uri) {
        return await this.transcribeAudio(uri);
      }

      return null;
    } catch (error) {
      console.error('Stop recording error:', error);
      return null;
    }
  }

  private async transcribeAudio(audioUri: string): Promise<string | null> {
    try {
      // In production, send to speech-to-text API (Whisper, Google Speech, etc.)
      // For now, return placeholder
      console.log('Transcribing audio from:', audioUri);

      // Clean up audio file
      await FileSystem.deleteAsync(audioUri, { idempotent: true });

      return 'Sample transcription';
    } catch (error) {
      console.error('Transcription error:', error);
      return null;
    }
  }

  async speakText(
    text: string,
    options?: {
      language?: string;
      pitch?: number;
      rate?: number;
      voice?: string;
    }
  ): Promise<void> {
    try {
      if (this.speechSynthesisInProgress) {
        await Speech.stop();
      }

      this.speechSynthesisInProgress = true;

      const defaultOptions = {
        language: 'en-US',
        pitch: 1.0,
        rate: 0.95,
        ...options,
      };

      await Speech.speak(text, {
        ...defaultOptions,
        onDone: () => {
          this.speechSynthesisInProgress = false;
        },
        onError: () => {
          this.speechSynthesisInProgress = false;
        },
      });
    } catch (error) {
      console.error('Speech synthesis error:', error);
      this.speechSynthesisInProgress = false;
    }
  }

  async stopSpeaking(): Promise<void> {
    try {
      await Speech.stop();
      this.speechSynthesisInProgress = false;
    } catch (error) {
      console.error('Stop speaking error:', error);
    }
  }

  // ============================================================================
  // CAMERA & POSITION SCANNING
  // ============================================================================

  async scanChessPosition(): Promise<string | null> {
    try {
      // Request camera permission
      const { status } = await Camera.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera access is required to scan chess positions.');
        return null;
      }

      // In production, implement camera view with position detection
      // This would use computer vision to detect chess pieces and board
      // For now, return sample FEN
      return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    } catch (error) {
      console.error('Chess position scanning error:', error);
      return null;
    }
  }

  // ============================================================================
  // PUSH NOTIFICATIONS
  // ============================================================================

  async registerForPushNotifications(): Promise<string | null> {
    try {
      if (!Device.isDevice) {
        console.log('Push notifications only work on physical devices');
        return null;
      }

      // Get notification permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        Alert.alert(
          'Notifications Disabled',
          'Enable notifications in settings to receive training reminders and game updates.',
        );
        return null;
      }

      // Get push token
      const token = await Notifications.getExpoPushTokenAsync();
      console.log('Push token:', token.data);

      // Configure notification channels (Android)
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#007cba',
        });

        await Notifications.setNotificationChannelAsync('training', {
          name: 'Training Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          sound: 'default',
        });

        await Notifications.setNotificationChannelAsync('games', {
          name: 'Game Updates',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }

      return token.data;
    } catch (error) {
      console.error('Push notification registration error:', error);
      return null;
    }
  }

  async scheduleTrainingReminder(time: Date, message: string): Promise<void> {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '♟️ Training Time!',
          body: message,
          data: { type: 'training_reminder' },
          sound: 'default',
          badge: 1,
        },
        trigger: time,
      });

      await this.provideHapticFeedback('success');
    } catch (error) {
      console.error('Schedule notification error:', error);
    }
  }

  async sendLocalNotification(title: string, body: string, data?: any): Promise<void> {
    try {
      await Notifications.presentNotificationAsync({
        title,
        body,
        data,
        ios: {
          sound: true,
        },
        android: {
          channelId: 'default',
          priority: 'high',
        },
      });
    } catch (error) {
      console.error('Local notification error:', error);
    }
  }

  // ============================================================================
  // BACKGROUND TASKS
  // ============================================================================

  async registerBackgroundTasks(): Promise<void> {
    try {
      // Register background sync task
      await TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
        try {
          console.log('Running background sync...');

          // Perform sync operations
          // - Upload offline games
          // - Download new puzzles
          // - Sync user progress

          return BackgroundFetch.BackgroundFetchResult.NewData;
        } catch (error) {
          console.error('Background sync error:', error);
          return BackgroundFetch.BackgroundFetchResult.Failed;
        }
      });

      // Register puzzle download task
      await TaskManager.defineTask(PUZZLE_DOWNLOAD_TASK, async () => {
        try {
          console.log('Downloading puzzles for offline use...');

          // Download and cache puzzles
          // This would fetch puzzles from the API and store in WatermelonDB

          return BackgroundFetch.BackgroundFetchResult.NewData;
        } catch (error) {
          console.error('Puzzle download error:', error);
          return BackgroundFetch.BackgroundFetchResult.Failed;
        }
      });

      // Register background fetch
      await BackgroundFetch.registerTaskAsync(BACKGROUND_SYNC_TASK, {
        minimumInterval: 15 * 60, // 15 minutes
        stopOnTerminate: false,
        startOnBoot: true,
      });

      await BackgroundFetch.registerTaskAsync(PUZZLE_DOWNLOAD_TASK, {
        minimumInterval: 60 * 60, // 1 hour
        stopOnTerminate: false,
        startOnBoot: true,
      });

      console.log('Background tasks registered successfully');
    } catch (error) {
      console.error('Background task registration error:', error);
    }
  }

  async unregisterBackgroundTasks(): Promise<void> {
    try {
      await BackgroundFetch.unregisterTaskAsync(BACKGROUND_SYNC_TASK);
      await BackgroundFetch.unregisterTaskAsync(PUZZLE_DOWNLOAD_TASK);
      console.log('Background tasks unregistered');
    } catch (error) {
      console.error('Background task unregistration error:', error);
    }
  }

  // ============================================================================
  // NETWORK & CONNECTIVITY
  // ============================================================================

  async getNetworkState(): Promise<Network.NetworkState> {
    try {
      return await Network.getNetworkStateAsync();
    } catch (error) {
      console.error('Network state error:', error);
      return {
        type: Network.NetworkStateType.UNKNOWN,
        isConnected: false,
        isInternetReachable: false,
      };
    }
  }

  async isConnected(): Promise<boolean> {
    try {
      const state = await this.getNetworkState();
      return state.isInternetReachable ?? false;
    } catch (error) {
      console.error('Connection check error:', error);
      return false;
    }
  }

  // ============================================================================
  // SECURE STORAGE
  // ============================================================================

  async saveSecureData(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.error('Secure storage save error:', error);
      throw error;
    }
  }

  async getSecureData(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error('Secure storage get error:', error);
      return null;
    }
  }

  async deleteSecureData(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error('Secure storage delete error:', error);
    }
  }
}

// Export singleton instance
export const nativeFeatures = NativeFeatures.getInstance();