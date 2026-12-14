import React, { memo, useCallback } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { Colors } from '../../constants/colors'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { TopBarTokens } from '../../constants/topBarTokens'
import { GlassSurface, useGlassSupport } from './glassSupport'

/** The round button sits where the camera stood: 40 round, its top at the camera's top. */
const SLOT_WIDTH = 48
const SLOT_HEIGHT = 26
const CIRCLE = 40
const CIRCLE_BOTTOM = 4
/** "ستروك أبيض خفيف" (Dec 13): one thin white line around the glass. */
const STROKE_WIDTH = 1

export interface GlassAddButtonProps {
  onPress: () => void
  testID: string
  label: string
}

/**
 * Centre "add listing" button of the smart home tab bar (Dec 13: the camera
 * drawing and picture are gone): a still, round glass button with a thin white
 * line around it and a plus, above its label. Nothing on it moves, so it costs
 * nothing per frame.
 */
export const GlassAddButton = memo(function GlassAddButton({ onPress, testID, label }: GlassAddButtonProps) {
  const glass = useGlassSupport()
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
        <View testID={`${testID}-circle`} pointerEvents="none" style={s.circle}>
          <GlassSurface borderRadius={CIRCLE / 2} noBorder support={glass} />
          <View style={s.stroke} />
          <Ionicons name="add" size={22} color={Colors.primary} />
        </View>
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
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BottomBarTokens.expandedRadius,
  },
  pressed: {
    transform: [{ translateY: 1 }, { scale: 0.92 }],
  },
  slot: {
    width: SLOT_WIDTH,
    height: SLOT_HEIGHT,
  },
  circle: {
    position: 'absolute',
    bottom: CIRCLE_BOTTOM,
    left: (SLOT_WIDTH - CIRCLE) / 2,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...TopBarTokens.buttonShadow,
  },
  stroke: {
    ...StyleSheet.absoluteFill,
    borderRadius: CIRCLE / 2,
    borderWidth: STROKE_WIDTH,
    borderColor: Colors.white,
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
