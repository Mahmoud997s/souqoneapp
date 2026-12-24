import React from 'react';
import { TouchableOpacity, Text, StyleSheet, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { createShadow } from '../../constants/shadows';
import { Typography } from '../../constants/typography';

interface FilterChipProps {
  label: string;
  isActive: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function FilterChip({ label, isActive, onPress, style, textStyle }: FilterChipProps) {
  return (
    <TouchableOpacity
      style={[s.chip, isActive && s.chipActive, style]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {isActive && (
        <Ionicons name="checkmark" size={14} color={Colors.white} style={s.icon} />
      )}
      <Text style={[s.chipTxt, isActive && s.chipTxtActive, textStyle]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 5,
    ...createShadow({ color: Colors.primaryDark, offsetY: 1, opacity: 0.05, radius: 2, elevation: 1 }),
  },
  chipActive: {
    backgroundColor: Colors.primaryStrong,
    borderColor: Colors.primaryStrong,
    ...createShadow({ color: Colors.primary, offsetY: 1, opacity: 0.15, radius: 3, elevation: 1 }),
  },
  chipTxt: {
    ...Typography.small.bold,
    color: Colors.text2,
    textAlign: 'center',
    writingDirection: 'rtl',
    includeFontPadding: false,
  },
  chipTxtActive: {
    color: Colors.white,
  },
  icon: {
    marginEnd: 4,
  },
});
