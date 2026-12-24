import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Platform,
  StyleProp,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { Spacing } from '../../constants/spacing';
import { Radius } from '../../constants/radius';
import { openSupportMail } from '../../utils/openSupportMail';
import { NoShadow, Shadows, createShadow } from '../../constants/shadows';
import { Typography } from '../../constants/typography';

export interface SupportHelpButtonProps {
  title?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  iconName?: keyof typeof Ionicons.glyphMap;
  variant?: 'outline' | 'subtle';
}

export function SupportHelpButton({
  title = 'تحتاج للمساعدة؟ تواصل مع الدعم الفني',
  onPress = openSupportMail,
  style,
  textStyle,
  iconName = 'headset-outline',
  variant = 'outline',
}: SupportHelpButtonProps) {
  const isSubtle = variant === 'subtle';
  const isOutline = !isSubtle;
  const iconColor = Colors.primary;

  return (
    <TouchableOpacity
      style={[
        styles.button,
        isOutline && styles.buttonOutline,
        isSubtle && styles.buttonSubtle,
        style,
      ]}
      activeOpacity={0.85}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <Ionicons name={iconName} size={18} color={iconColor} />
      <Text
        style={[
          styles.text,
          isOutline && styles.textOutline,
          isSubtle && styles.textSubtle,
          textStyle,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    backgroundColor: Colors.white,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: Radius.lg || 14,
    marginHorizontal: Spacing.space4,
    marginTop: Spacing.space2,
    marginBottom: Spacing.space3,
    gap: 8,
    ...Shadows.raisedSmall,
  },
  buttonOutline: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    ...createShadow({ color: Colors.slateHeading, offsetY: 1, opacity: 0.05, radius: 3, elevation: 1, tintAndroid: true }),
  },
  buttonSubtle: {
    backgroundColor: Colors.slateSubtleBg,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    ...NoShadow,
  },
  text: {
    ...Typography.label.bold,
    color: Colors.slateDark,
    textAlign: 'center',
    writingDirection: 'rtl',
    paddingTop: Platform.OS === 'android' ? 2 : 1,
    includeFontPadding: false,
  },
  textOutline: {
    color: Colors.slateDark,
  },
  textSubtle: {
    color: Colors.text2,
  },
});
