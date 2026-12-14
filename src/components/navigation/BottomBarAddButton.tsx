import React, { memo, useCallback, useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import * as Haptics from 'expo-haptics'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { Colors } from '../../constants/colors'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { BrandFill, MARBLE_WAVES } from '../ui/BrandFill'
import { BottomBarIcon } from './BottomBarTab'

const CIRCLE = BottomBarTokens.addCircleSize
const SLOT = BottomBarTokens.addSlot

export interface BottomBarAddButtonProps {
  onPress: () => void
  testID: string
  label: string
  /** A finger dragging along the bar is over the button: it grows a little. */
  hovered?: boolean
}

/**
 * The "add listing" button of every bottom bar (prototype Dec 14): a still,
 * round marble glass circle with a thin glass edge and a white plus, above its
 * label. The circle draws once; only a press or a drag over it moves it.
 */
export const BottomBarAddButton = memo(function BottomBarAddButton({ onPress, testID, label, hovered = false }: BottomBarAddButtonProps) {
  const scale = useSharedValue(1)

  useEffect(() => {
    scale.value = hovered
      ? withSpring(1.08, { damping: 10, stiffness: 300 })
      : withSpring(1, { damping: 12, stiffness: 250 })
  }, [hovered, scale])

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

  const handlePress = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    onPress()
  }, [onPress])

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={{ top: 8, bottom: 4, left: 4, right: 4 }}
      style={({ pressed }) => [s.button, pressed && s.pressed]}
    >
      <View style={s.slot}>
        <Animated.View testID={`${testID}-circle`} pointerEvents="none" style={[s.circle, circleStyle]}>
          <BrandFill
            width={CIRCLE}
            height={CIRCLE}
            radius={CIRCLE / 2}
            waves={MARBLE_WAVES}
            tone="marble"
            edge="glass"
            style={s.fill}
            testID={`${testID}-marble`}
          >
            <BottomBarIcon name="add" size={BottomBarTokens.addIconSize} onMarble />
          </BrandFill>
        </Animated.View>
      </View>
      <Text style={s.label} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
})

const s = StyleSheet.create({
  button: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BottomBarTokens.expandedRadius,
  },
  pressed: {
    transform: [{ translateY: 1 }, { scale: 0.92 }],
  },
  slot: {
    width: SLOT.width,
    height: SLOT.height,
  },
  circle: {
    position: 'absolute',
    bottom: SLOT.circleBottom,
    left: (SLOT.width - CIRCLE) / 2,
    width: CIRCLE,
    height: CIRCLE,
  },
  fill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.primary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
})
