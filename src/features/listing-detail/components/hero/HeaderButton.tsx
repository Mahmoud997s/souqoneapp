import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { PressHaptics } from '../../../../utils/pressHaptics'

const SIZE = 36

export interface HeaderButtonProps {
  testID: string
  label: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  /** Kept both over the photo and on the white bar. White and ink by default. */
  color?: string
  isBusy?: boolean
  /** 0 over the photo, 1 on the white bar. */
  fold: SharedValue<number>
  onPress: () => void
}

/** A round button of the page's header: dark glass over the photo, plain on the white bar. */
export function HeaderButton({ testID, label, icon, color, isBusy = false, fold, onPress }: HeaderButtonProps) {
  const glass = useAnimatedStyle(() => ({ opacity: 1 - fold.value }))
  const plain = useAnimatedStyle(() => ({ opacity: fold.value }))
  const face = (ink: string) =>
    isBusy ? <ActivityIndicator size="small" color={color ?? ink} /> : <Ionicons name={icon} size={20} color={color ?? ink} />
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.button, pressed && s.pressed]}
      onPress={onPress}
      onPressIn={PressHaptics.button}
      disabled={isBusy}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={isBusy ? { busy: true, disabled: true } : undefined}
    >
      <Animated.View style={[s.face, s.glass, glass]}>{face(Colors.white)}</Animated.View>
      <Animated.View style={[s.face, s.plain, plain]}>{face(Colors.cardTitle)}</Animated.View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  button: { width: SIZE, height: SIZE },
  pressed: { transform: [{ scale: 0.94 }] },
  face: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glass: { backgroundColor: Colors.scrimDark45 },
  plain: { backgroundColor: Colors.cardSoftSurface },
})
