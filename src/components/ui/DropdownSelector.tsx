import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { createShadow } from '../../constants/shadows';
import { Fonts, Typography } from '../../constants/typography';

interface DropdownSelectorProps {
  value?: string;
  placeholder: string;
  onPress: () => void;
  disabled?: boolean;
}

export function DropdownSelector({ value, placeholder, onPress, disabled = false }: DropdownSelectorProps) {
  return (
    <TouchableOpacity
      style={[
        s.dropdownSelector,
        value && s.dropdownSelectorActive,
        disabled && { opacity: 0.5 },
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[s.selectorText, !value && s.placeholderText]} numberOfLines={1}>
        {value || placeholder}
      </Text>
      <Ionicons name="chevron-back-outline" size={16} color={Colors.textMuted} />
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  dropdownSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    borderRadius: 6,
    paddingHorizontal: 12,
    height: 40,
    ...createShadow({ color: Colors.shadowBlack, offsetY: 1, opacity: 0.05, radius: 2, elevation: 1 }),
  },
  dropdownSelectorActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
  },
  selectorText: {
    ...Typography.small.bold,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  placeholderText: {
    color: Colors.textMuted,
    fontFamily: Fonts.regular,
  },
});
