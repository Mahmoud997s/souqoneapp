import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

const SIZES = {
  /** A section's page. */
  regular: { height: 60, title: Typography.large.heavy },
  /** A form's page, where the fields are what matters. */
  compact: { height: 52, title: Typography.title.heavy },
} as const
const BACK_ICON = 26

interface PageTitleProps {
  /** None on a page whose own drawing says what it is. */
  title?: string
  /** None on a page that nothing led to. */
  onBack?: () => void
  size?: keyof typeof SIZES
  testID?: string
  backTestID?: string
}

/** A page's first line: the way back and the page's name. */
export function PageTitle({ title, onBack, size = 'regular', testID, backTestID }: PageTitleProps) {
  const { height, title: titleText } = SIZES[size]
  return (
    <View testID={testID} style={[s.bar, { height }, !onBack && s.barAlone]}>
      {onBack && (
        <Pressable testID={backTestID} style={s.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="رجوع">
          <Ionicons name="chevron-forward" size={BACK_ICON} color={Colors.cardTitle} />
        </Pressable>
      )}
      {title ? (
        <Text style={[s.title, titleText]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {title}
        </Text>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2, paddingHorizontal: 10 },
  barAlone: { paddingHorizontal: Spacing.space4 },
  back: { width: Spacing.touch, height: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
})
