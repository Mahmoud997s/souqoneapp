import React, { useState } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'

const { pinned: PINNED, touch: TOUCH } = BROWSE
/** Enough of it shows to be touched. */
const IN_REACH = 0.5

interface PinnedHeaderProps {
  /** How much of it has come in, from 0 to 1. */
  share: SharedValue<number>
  onBack?: () => void
  /** The search and the filters' button. */
  children: React.ReactNode
}

/**
 * The header that comes in as the page's own search scrolls away. Until it is there, neither a finger nor
 * a screen reader finds it.
 */
export function PinnedHeader({ share, onBack, children }: PinnedHeaderProps) {
  const [isInReach, setInReach] = useState(false)
  useAnimatedReaction(
    () => share.value > IN_REACH,
    (isNear, wasNear) => {
      if (isNear !== (wasNear ?? false)) runOnJS(setInReach)(isNear)
    },
  )
  const style = useAnimatedStyle(() => ({
    opacity: share.value,
    transform: [{ translateY: (share.value - 1) * PINNED.rise }],
  }))
  return (
    <Animated.View
      testID="browse-pinned-header"
      style={[s.header, style]}
      pointerEvents={isInReach ? 'auto' : 'none'}
      accessibilityElementsHidden={!isInReach}
      importantForAccessibility={isInReach ? 'auto' : 'no-hide-descendants'}
    >
      {onBack && (
        <Pressable
          testID="browse-pinned-back"
          style={({ pressed }) => [s.back, pressed && s.pressed]}
          onPress={onBack}
          hitSlop={TOUCH.pinned}
          accessibilityRole="button"
          accessibilityLabel={T.back}
        >
          <Ionicons name="chevron-forward" size={PINNED.icon} color={Colors.cardTitle} />
        </Pressable>
      )}
      {children}
    </Animated.View>
  )
}

/** The phone's own bar over the page, of one colour with the header under it. */
export function StatusBarGround({ share, height }: { share: SharedValue<number>; height: number }) {
  const style = useAnimatedStyle(() => ({ opacity: share.value }))
  return <Animated.View style={[s.statusBar, { height }, style]} pointerEvents="none" />
}

const s = StyleSheet.create({
  statusBar: { position: 'absolute', top: 0, start: 0, end: 0, backgroundColor: Colors.cardMintSurface },
  header: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    height: PINNED.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: PINNED.gap,
    paddingTop: PINNED.top,
    paddingHorizontal: BROWSE.side,
    backgroundColor: Colors.cardMintSurface,
  },
  back: {
    width: PINNED.button,
    height: PINNED.button,
    borderRadius: PINNED.button / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  pressed: { transform: [{ scale: 0.95 }] },
})
