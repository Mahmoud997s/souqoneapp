import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors } from '../../constants/colors';
import { Radius } from '../../constants/radius';
import { Spacing } from '../../constants/spacing';

interface PaginationErrorRowProps {
  message: string;
  onRetry: () => void;
  /** Section name in front of the row's and the button's test ids, e.g. `parts`. */
  testIDPrefix: string;
}

/** Shown under a browse list when its next page failed to load. */
export function PaginationErrorRow({ message, onRetry, testIDPrefix }: PaginationErrorRowProps) {
  return (
    <View style={s.row} testID={`${testIDPrefix}-pagination-error`}>
      <Text style={s.message}>{message}</Text>
      <TouchableOpacity
        style={s.retryButton}
        onPress={() => onRetry()}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="إعادة المحاولة"
        testID={`${testIDPrefix}-pagination-retry-button`}
      >
        <Text style={s.retryText}>إعادة المحاولة</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    paddingVertical: Spacing.space4,
    paddingHorizontal: Spacing.space4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
  },
  message: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 19,
    color: Colors.error,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  retryButton: {
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space2,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
});
