import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Typography } from '../../constants/typography'

export interface SafetyTipsProps {
  role: 'buyer' | 'seller'
  title: string
  tips: readonly string[]
}

/**
 * SafetyTips
 * Informational safety guidelines card for buyers/sellers.
 */
export function SafetyTips({ role, title, tips }: SafetyTipsProps) {
  if (!tips || tips.length === 0) {
    return null
  }

  const isBuyer = role === 'buyer'

  return (
    <View style={s.card}>
      <View style={s.headerRow}>
        <Ionicons
          name="shield-checkmark"
          size={20}
          color={isBuyer ? Colors.primary : Colors.accent}
        />
        <Text style={s.title}>{title}</Text>
      </View>

      <View style={s.tipsList}>
        {tips.map((tip, index) => (
          <View key={index} style={s.tipRow}>
            <Text style={s.bulletPoint}>•</Text>
            <Text style={s.tipText}>{tip}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    padding: Spacing.space4,
    marginHorizontal: Spacing.space4,
    marginVertical: Spacing.space2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    marginBottom: Spacing.space2,
  },
  title: {
    ...Typography.lead.bold,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  tipsList: {
    gap: Spacing.space2,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  bulletPoint: {
    ...RTLText,
    ...Typography.body.bold,
    color: Colors.primary,
  },
  tipText: {
    flex: 1,
    ...Typography.label.regular,
    color: Colors.text2,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
