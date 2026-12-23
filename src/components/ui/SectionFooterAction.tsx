import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, type ImageRequireSource } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActionBanner } from './ActionBanner';
import { SupportHelpButton } from './SupportHelpButton';
import { Spacing } from '../../constants/spacing';

export interface SectionFooterActionProps {
  title: string;
  subtitle: string;
  buttonText: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  iconImage?: ImageRequireSource;
  onPress: () => void;
  gradientColors?: [string, string, string];
  supportTitle?: string;
  onSupportPress?: () => void;
  style?: StyleProp<ViewStyle>;
  bannerStyle?: StyleProp<ViewStyle>;
  supportStyle?: StyleProp<ViewStyle>;
}

export function SectionFooterAction({
  title,
  subtitle,
  buttonText,
  iconName,
  iconImage,
  onPress,
  gradientColors,
  supportTitle = 'تحتاج للمساعدة؟ تواصل مع الدعم الفني',
  onSupportPress,
  style,
  bannerStyle,
  supportStyle,
}: SectionFooterActionProps) {
  return (
    <View style={[styles.wrapper, style]}>
      <ActionBanner
        title={title}
        subtitle={subtitle}
        buttonText={buttonText}
        iconName={iconName}
        iconImage={iconImage}
        onPress={onPress}
        gradientColors={gradientColors}
        style={bannerStyle}
      />
      <SupportHelpButton
        title={supportTitle}
        variant="outline"
        onPress={onSupportPress}
        style={[styles.support, supportStyle]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  support: {
    marginHorizontal: Spacing.space4,
    marginTop: 0,
    marginBottom: Spacing.space4,
  },
});
