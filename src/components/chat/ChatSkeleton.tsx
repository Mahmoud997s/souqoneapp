import React, { useEffect, useRef } from 'react'
import { View, StyleSheet, Animated, DimensionValue } from 'react-native'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { useAppReducedMotion } from '../../utils/listing-detail/useAppReducedMotion'

interface SkeletonBubble {
  isOwn: boolean
  width: DimensionValue
  height: number
  marginTop: number
}

const SKELETON_BUBBLES: SkeletonBubble[] = [
  { isOwn: false, width: '60%', height: 44, marginTop: Spacing.space4 },
  { isOwn: true, width: '40%', height: 44, marginTop: Spacing.space3 },
  { isOwn: true, width: '75%', height: 64, marginTop: Spacing.space1 },
  { isOwn: false, width: '50%', height: 44, marginTop: Spacing.space4 },
  { isOwn: false, width: '70%', height: 84, marginTop: Spacing.space1 },
  { isOwn: true, width: '50%', height: 44, marginTop: Spacing.space4 },
]

export function ChatSkeleton() {
  const isReducedMotion = useAppReducedMotion()
  const pulseAnim = useRef(new Animated.Value(isReducedMotion ? 0.7 : 0.45)).current

  useEffect(() => {
    if (isReducedMotion) {
      pulseAnim.setValue(0.7)
      return
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.45, duration: 800, useNativeDriver: true }),
      ])
    )
    animation.start()
    return () => animation.stop()
  }, [isReducedMotion, pulseAnim])

  return (
    <View style={s.container} testID="chat-skeleton">
      {SKELETON_BUBBLES.map((b, i) => (
        <View
          key={i}
          testID={`chat-skeleton-row-${i}`}
          style={[s.msgRow, b.isOwn ? s.msgOwn : s.msgOther, { marginTop: b.marginTop }]}
        >
          <Animated.View
            testID={`chat-skeleton-bubble-${i}`}
            style={[
              s.bubble,
              b.isOwn ? s.bubbleOwn : s.bubbleOther,
              { width: b.width, height: b.height, opacity: pulseAnim },
            ]}
          />
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.space4,
    paddingTop: Spacing.space4,
  },
  msgRow: {
    width: '100%',
  },
  msgOwn: {
    alignItems: 'flex-start',
  },
  msgOther: {
    alignItems: 'flex-end',
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 14,
  },
  bubbleOwn: {
    backgroundColor: Colors.chatOwnBubbleBg,
  },
  bubbleOther: {
    backgroundColor: Colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
})
