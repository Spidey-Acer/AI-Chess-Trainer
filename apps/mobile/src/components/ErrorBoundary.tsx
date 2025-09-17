import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as FileSystem from 'expo-file-system';
import * as MailComposer from 'expo-mail-composer';
import * as Clipboard from 'expo-clipboard';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: any;
  errorId: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<ErrorFallbackProps>;
}

interface ErrorFallbackProps {
  error: Error | null;
  errorInfo: any;
  errorId: string;
  resetError: () => void;
  reportError: () => void;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
      errorId: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    // Log the error details
    this.setState({
      error,
      errorInfo,
    });

    // Log to console for debugging
    console.error('ErrorBoundary caught an error:', error);
    console.error('Error info:', errorInfo);

    // Log to crash reporting service in production
    this.logErrorToService(error, errorInfo);

    // Save error log to device
    this.saveErrorLog(error, errorInfo);
  }

  private async logErrorToService(error: Error, errorInfo: any) {
    try {
      // In production, you would send this to a crash reporting service
      // like Sentry, Bugsnag, or Firebase Crashlytics

      const errorData = {
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
        errorId: this.state.errorId,
        appVersion: '1.0.0', // You'd get this from app config
        platform: 'mobile',
      };

      // Placeholder for crash reporting service
      console.log('Would send to crash reporting service:', errorData);
    } catch (loggingError) {
      console.error('Failed to log error to service:', loggingError);
    }
  }

  private async saveErrorLog(error: Error, errorInfo: any) {
    try {
      const errorLog = {
        timestamp: new Date().toISOString(),
        errorId: this.state.errorId,
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        userAgent: global.navigator?.userAgent || 'N/A',
        url: global.location?.href || 'N/A',
      };

      const fileName = `error_${this.state.errorId}.json`;
      const filePath = FileSystem.documentDirectory + 'errors/' + fileName;

      // Ensure errors directory exists
      const errorDir = FileSystem.documentDirectory + 'errors/';
      const dirInfo = await FileSystem.getInfoAsync(errorDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(errorDir, { intermediates: true });
      }

      // Save error log
      await FileSystem.writeAsStringAsync(filePath, JSON.stringify(errorLog, null, 2));

      console.log('Error log saved to:', filePath);
    } catch (saveError) {
      console.error('Failed to save error log:', saveError);
    }
  }

  private resetError = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
    });
  };

  private reportError = async () => {
    try {
      const { error, errorInfo, errorId } = this.state;

      if (!error) return;

      const errorReport = `
Error ID: ${errorId}
Timestamp: ${new Date().toISOString()}

Error Message:
${error.message}

Stack Trace:
${error.stack}

Component Stack:
${errorInfo?.componentStack || 'N/A'}

App Version: 1.0.0
Platform: Mobile
`;

      // Copy to clipboard
      await Clipboard.setStringAsync(errorReport);

      // Check if mail composer is available
      const isAvailable = await MailComposer.isAvailableAsync();

      if (isAvailable) {
        await MailComposer.composeAsync({
          recipients: ['support@chessmind.ai'],
          subject: `ChessMind AI Mobile Error Report - ${errorId}`,
          body: errorReport,
        });
      } else {
        Alert.alert(
          'Error Report Copied',
          'The error report has been copied to your clipboard. Please email it to support@chessmind.ai',
          [{ text: 'OK' }]
        );
      }
    } catch (reportError) {
      console.error('Failed to report error:', reportError);
      Alert.alert(
        'Failed to Report Error',
        'Unable to send error report. Please try again later.',
        [{ text: 'OK' }]
      );
    }
  };

  render() {
    if (this.state.hasError) {
      // Use custom fallback component if provided
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback;
        return (
          <FallbackComponent
            error={this.state.error}
            errorInfo={this.state.errorInfo}
            errorId={this.state.errorId}
            resetError={this.resetError}
            reportError={this.reportError}
          />
        );
      }

      // Use default error UI
      return <DefaultErrorFallback {...this.state} resetError={this.resetError} reportError={this.reportError} />;
    }

    return this.props.children;
  }
}

// Default error fallback component
function DefaultErrorFallback({
  error,
  errorInfo,
  errorId,
  resetError,
  reportError,
}: ErrorFallbackProps) {
  const [showDetails, setShowDetails] = React.useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Error Icon */}
        <View style={styles.iconContainer}>
          <Icon name="alert-circle" size={80} color="#ef4444" />
        </View>

        {/* Error Message */}
        <Text style={styles.title}>Oops! Something went wrong</Text>

        <Text style={styles.subtitle}>
          The app encountered an unexpected error. We apologize for the inconvenience.
        </Text>

        {/* Error ID */}
        <View style={styles.errorIdContainer}>
          <Text style={styles.errorIdLabel}>Error ID:</Text>
          <Text style={styles.errorId}>{errorId}</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.primaryButton} onPress={resetError}>
            <Icon name="refresh" size={20} color="#ffffff" />
            <Text style={styles.primaryButtonText}>Try Again</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={reportError}>
            <Icon name="bug-outline" size={20} color="#6b7280" />
            <Text style={styles.secondaryButtonText}>Report Issue</Text>
          </TouchableOpacity>
        </View>

        {/* Show/Hide Details */}
        <TouchableOpacity
          style={styles.detailsToggle}
          onPress={() => setShowDetails(!showDetails)}
        >
          <Text style={styles.detailsToggleText}>
            {showDetails ? 'Hide' : 'Show'} Technical Details
          </Text>
          <Icon
            name={showDetails ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6b7280"
          />
        </TouchableOpacity>

        {/* Technical Details */}
        {showDetails && (
          <View style={styles.details}>
            <Text style={styles.detailsTitle}>Technical Details</Text>

            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Error Message:</Text>
              <Text style={styles.detailText}>{error?.message || 'Unknown error'}</Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailLabel}>Stack Trace:</Text>
              <ScrollView style={styles.stackTrace} horizontal>
                <Text style={styles.stackTraceText}>
                  {error?.stack || 'No stack trace available'}
                </Text>
              </ScrollView>
            </View>

            {errorInfo?.componentStack && (
              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Component Stack:</Text>
                <ScrollView style={styles.stackTrace} horizontal>
                  <Text style={styles.stackTraceText}>{errorInfo.componentStack}</Text>
                </ScrollView>
              </View>
            )}
          </View>
        )}

        {/* Help Text */}
        <Text style={styles.helpText}>
          If this problem persists, please contact our support team at{' '}
          <Text style={styles.emailText}>support@chessmind.ai</Text>
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// Hook for functional components to catch errors
export function useErrorHandler() {
  return React.useCallback((error: Error, errorInfo?: any) => {
    // This would typically integrate with the same error reporting service
    console.error('Caught error in component:', error);

    // You could also trigger a state update to show an error UI
    // or navigate to an error screen
  }, []);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flexGrow: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  errorIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
  errorIdLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
    marginRight: 8,
  },
  errorId: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#374151',
  },
  actions: {
    width: '100%',
    gap: 12,
    marginBottom: 32,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6b7280',
  },
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  detailsToggleText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  details: {
    width: '100%',
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 16,
  },
  detailSection: {
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  stackTrace: {
    backgroundColor: '#1f2937',
    padding: 12,
    borderRadius: 4,
    maxHeight: 150,
  },
  stackTraceText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#f3f4f6',
    lineHeight: 16,
  },
  helpText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  emailText: {
    color: '#3b82f6',
    fontWeight: '500',
  },
});