import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
  TouchableOpacityProps,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

export interface LoadingButtonProps extends TouchableOpacityProps {
  title: string;
  loading?: boolean;
  loadingText?: string;
  loadingColor?: string;
  textStyle?: TextStyle;
  loadingStyle?: ViewStyle;
  variant?: 'primary' | 'secondary' | 'outline' | 'text';
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function LoadingButton({
  title,
  loading = false,
  loadingText,
  loadingColor,
  textStyle,
  loadingStyle,
  variant = 'primary',
  size = 'medium',
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  disabled,
  onPress,
  ...props
}: LoadingButtonProps) {
  const { colors } = useTheme();

  const isDisabled = disabled || loading;

  // Get variant styles
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: isDisabled ? colors.surfaceVariant : colors.primary,
          borderColor: isDisabled ? colors.surfaceVariant : colors.primary,
          textColor: isDisabled ? colors.onSurfaceVariant : colors.onPrimary,
        };
      case 'secondary':
        return {
          backgroundColor: isDisabled ? colors.surfaceVariant : colors.secondary,
          borderColor: isDisabled ? colors.surfaceVariant : colors.secondary,
          textColor: isDisabled ? colors.onSurfaceVariant : colors.onSecondary,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderColor: isDisabled ? colors.surfaceVariant : colors.primary,
          textColor: isDisabled ? colors.onSurfaceVariant : colors.primary,
        };
      case 'text':
        return {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          textColor: isDisabled ? colors.onSurfaceVariant : colors.primary,
        };
      default:
        return {
          backgroundColor: isDisabled ? colors.surfaceVariant : colors.primary,
          borderColor: isDisabled ? colors.surfaceVariant : colors.primary,
          textColor: isDisabled ? colors.onSurfaceVariant : colors.onPrimary,
        };
    }
  };

  // Get size styles
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          height: 36,
          paddingHorizontal: 16,
          fontSize: 14,
          borderRadius: 6,
        };
      case 'medium':
        return {
          height: 44,
          paddingHorizontal: 20,
          fontSize: 16,
          borderRadius: 8,
        };
      case 'large':
        return {
          height: 52,
          paddingHorizontal: 24,
          fontSize: 18,
          borderRadius: 10,
        };
      default:
        return {
          height: 44,
          paddingHorizontal: 20,
          fontSize: 16,
          borderRadius: 8,
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();

  const buttonStyles = [
    styles.button,
    {
      backgroundColor: variantStyles.backgroundColor,
      borderColor: variantStyles.borderColor,
      height: sizeStyles.height,
      paddingHorizontal: sizeStyles.paddingHorizontal,
      borderRadius: sizeStyles.borderRadius,
      ...(fullWidth && { width: '100%' }),
      ...(variant === 'outline' && { borderWidth: 1 }),
    },
    style,
  ];

  const textStyles = [
    styles.text,
    {
      color: variantStyles.textColor,
      fontSize: sizeStyles.fontSize,
      fontFamily: 'Inter-SemiBold',
    },
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      disabled={isDisabled}
      onPress={onPress}
      activeOpacity={0.7}
      {...props}
    >
      <View style={styles.content}>
        {loading ? (
          <View style={[styles.loadingContent, loadingStyle]}>
            <ActivityIndicator
              size="small"
              color={loadingColor || variantStyles.textColor}
              style={styles.spinner}
            />
            {loadingText && (
              <Text style={textStyles}>
                {loadingText}
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.normalContent}>
            {leftIcon && (
              <View style={styles.leftIcon}>
                {leftIcon}
              </View>
            )}

            <Text style={textStyles} numberOfLines={1}>
              {title}
            </Text>

            {rightIcon && (
              <View style={styles.rightIcon}>
                {rightIcon}
              </View>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

// Preset button variants for common use cases
export function PrimaryButton(props: Omit<LoadingButtonProps, 'variant'>) {
  return <LoadingButton {...props} variant="primary" />;
}

export function SecondaryButton(props: Omit<LoadingButtonProps, 'variant'>) {
  return <LoadingButton {...props} variant="secondary" />;
}

export function OutlineButton(props: Omit<LoadingButtonProps, 'variant'>) {
  return <LoadingButton {...props} variant="outline" />;
}

export function TextButton(props: Omit<LoadingButtonProps, 'variant'>) {
  return <LoadingButton {...props} variant="text" />;
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    elevation: 0,
    shadowColor: 'transparent',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  normalContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  text: {
    textAlign: 'center',
  },
  spinner: {
    marginRight: 8,
  },
  leftIcon: {
    marginRight: 8,
  },
  rightIcon: {
    marginLeft: 8,
  },
});