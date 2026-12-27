import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { detailText } from './detailTokens'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'

export interface RatingBadgeProps {
  rating: number
  count: number
  /** Given when the badge opens the reviews it counts. */
  onPress?: () => void
}

/** A star, the average and how many gave it. */
export function RatingBadge({ rating, count, onPress }: RatingBadgeProps) {
  const reviews = countAr(count, COUNT_WORDS.review)
  const label = `التقييم ${rating.toFixed(1)} من 5، ${reviews}`
  const content = (
    <>
      <Ionicons name="star" size={14} color={Colors.amberGold} />
      <Text style={detailText.strong}>{rating.toFixed(1)}</Text>
      <Text style={detailText.muted}>({reviews})</Text>
    </>
  )
  if (!onPress) {
    return (
      <View style={s.badge} accessible accessibilityLabel={label}>
        {content}
      </View>
    )
  }
  return (
    <Pressable testID="btn-rating-summary" style={s.badge} onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label}>
      {content}
    </Pressable>
  )
}

const s = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.cardNoteSurface,
  },
})
