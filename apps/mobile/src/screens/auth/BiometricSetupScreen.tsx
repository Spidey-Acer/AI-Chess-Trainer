import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as LocalAuthentication from 'expo-local-authentication';
import { LinearGradient } from 'expo-linear-gradient';

import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { LoadingButton } from '../../components/LoadingButton';

export function BiometricSetupScreen({ navigation }: { navigation: any }) {
  const { enableBiometric, user } = useAuth();
  const { colors } = useTheme();

  const [isLoading, setIsLoading] = useState(false);
  const [biometricType, setBiometricType] = useState<string | null>(null);
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    checkBiometricAvailability();
  }, []);

  const checkBiometricAvailability = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

      setIsAvailable(hasHardware && isEnrolled);

      // Determine biometric type
      if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        setBiometricType('Face ID');
      } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        setBiometricType('Fingerprint');
      } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
        setBiometricType('Iris');
      } else {
        setBiometricType('Biometric');
      }
    } catch (error) {
      console.error('Failed to check biometric availability:', error);
      setIsAvailable(false);
    }
  };

  const handleEnableBiometric = async () => {
    if (!isAvailable) {
      Alert.alert(
        'Biometric Not Available',
        'Biometric authentication is not available on this device or not set up.',
        [{ text: 'OK' }]
      );
      return;
    }

    setIsLoading(true);
    try {
      await enableBiometric();

      Alert.alert(
        'Success!',
        `${biometricType} has been enabled for ChessMind AI. You can now use it to sign in quickly and securely.`,
        [
          {
            text: 'Continue',
            onPress: () => {
              // Navigation will be handled by the auth context
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        'Setup Failed',
        error.message || `Failed to enable ${biometricType}. Please try again.`,
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    Alert.alert(
      'Skip Biometric Setup?',
      'You can always enable biometric authentication later in Settings.',
      [
        { text: 'Go Back', style: 'cancel' },
        {
          text: 'Skip',
          onPress: () => {
            // Navigate to main app
            // The auth context will handle this automatically
          },
        },
      ]
    );
  };

  const getBiometricIcon = () => {
    switch (biometricType) {
      case 'Face ID':
        return 'face-recognition';
      case 'Fingerprint':
        return 'fingerprint';
      case 'Iris':
        return 'eye';
      default:
        return 'security';
    }
  };

  const getBenefits = () => [
    {
      icon: 'lightning-bolt',
      title: 'Quick Access',
      description: 'Sign in instantly without typing your password',
    },
    {
      icon: 'shield-check',
      title: 'Enhanced Security',
      description: 'Your biometric data never leaves your device',
    },
    {
      icon: 'lock',
      title: 'Privacy Protection',
      description: 'Keep your account secure with advanced authentication',
    },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <LinearGradient
            colors={[`${colors.primary}20`, `${colors.secondary}20`]}
            style={styles.iconContainer}
          >
            <Icon
              name={getBiometricIcon()}
              size={64}
              color={colors.primary}
            />
          </LinearGradient>

          <Text style={[styles.title, { color: colors.onSurface }]}>
            Enable {biometricType}
          </Text>

          <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
            {isAvailable
              ? `Use ${biometricType} for quick and secure access to your ChessMind AI account.`
              : `${biometricType} is not available on this device.`
            }
          </Text>
        </View>

        {/* Benefits */}
        {isAvailable && (
          <View style={styles.benefits}>
            <Text style={[styles.benefitsTitle, { color: colors.onSurface }]}>
              Why enable {biometricType}?
            </Text>

            {getBenefits().map((benefit, index) => (
              <View
                key={index}
                style={[styles.benefitItem, { backgroundColor: colors.surface }]}
              >
                <View style={[styles.benefitIcon, { backgroundColor: `${colors.primary}10` }]}>
                  <Icon name={benefit.icon} size={24} color={colors.primary} />
                </View>

                <View style={styles.benefitContent}>
                  <Text style={[styles.benefitTitle, { color: colors.onSurface }]}>
                    {benefit.title}
                  </Text>
                  <Text style={[styles.benefitDescription, { color: colors.onSurfaceVariant }]}>
                    {benefit.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Security Note */}
        {isAvailable && (
          <View style={[styles.securityNote, { backgroundColor: colors.surface }]}>
            <Icon name="information" size={20} color={colors.info} />
            <Text style={[styles.securityText, { color: colors.onSurface }]}>
              Your biometric data is stored securely on your device and never shared with ChessMind AI or third parties.
            </Text>
          </View>
        )}

        {/* Not Available Message */}
        {!isAvailable && (
          <View style={[styles.notAvailable, { backgroundColor: colors.errorContainer }]}>
            <Icon name="alert-circle" size={24} color={colors.error} />
            <View style={styles.notAvailableContent}>
              <Text style={[styles.notAvailableTitle, { color: colors.error }]}>
                {biometricType} Not Available
              </Text>
              <Text style={[styles.notAvailableText, { color: colors.onErrorContainer }]}>
                To use {biometricType}, please set it up in your device Settings first.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Actions */}
      <View style={styles.actions}>
        {isAvailable ? (
          <>
            <LoadingButton
              title={`Enable ${biometricType}`}
              onPress={handleEnableBiometric}
              loading={isLoading}
              style={[styles.enableButton, { backgroundColor: colors.primary }]}
              textStyle={[styles.enableButtonText, { color: colors.onPrimary }]}
              leftIcon={<Icon name={getBiometricIcon()} size={20} color={colors.onPrimary} />}
            />

            <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
              <Text style={[styles.skipButtonText, { color: colors.onSurfaceVariant }]}>
                Skip for now
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={[styles.settingsButton, { backgroundColor: colors.surface }]}
              onPress={() => {
                // Open device settings
                // This would need platform-specific implementation
                Alert.alert(
                  'Device Settings',
                  'Please open your device Settings to set up biometric authentication.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Icon name="cog" size={20} color={colors.primary} />
              <Text style={[styles.settingsButtonText, { color: colors.primary }]}>
                Open Settings
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleSkip} style={styles.continueButton}>
              <Text style={[styles.continueButtonText, { color: colors.primary }]}>
                Continue without {biometricType}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 24,
  },
  benefits: {
    marginBottom: 24,
  },
  benefitsTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  benefitIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  benefitContent: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  benefitDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  securityText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
    marginLeft: 12,
    flex: 1,
  },
  notAvailable: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  notAvailableContent: {
    flex: 1,
    marginLeft: 12,
  },
  notAvailableTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  notAvailableText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
  actions: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  enableButton: {
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  enableButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  skipButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  skipButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    borderRadius: 25,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  settingsButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginLeft: 8,
  },
  continueButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  continueButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
  },
});