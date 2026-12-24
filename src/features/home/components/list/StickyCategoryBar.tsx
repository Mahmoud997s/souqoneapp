import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import Animated, { Easing, useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES, type HomeCategory } from '../../../../constants/homeCategories'
import { createShadow } from '../../../../constants/shadows'
import { Typography } from '../../../../constants/typography'
import { PressHaptics } from '../../../../utils/pressHaptics'
import { HOME } from '../../homeTokens'

/** Far enough up to take the bar's shadow with it. */
const AWAY = -HOME.stickyBar.height * 1.15
const SLIDE = { duration: HOME.stickyBar.slideMs, easing: Easing.bezier(0.22, 1, 0.36, 1) }
const FADE = { duration: HOME.stickyBar.fadeMs }

interface StickyCategoryBarProps {
  isShown: SharedValue<boolean>
  onOpen: (category: HomeCategory) => void
}

/**
 * The sections, sliding down from the top edge once their pictures have scrolled away, and the only thing that
 * sticks there. The bar is solid, so the page passing under it never shows through its words. With reduced
 * motion it is simply there.
 */
export const StickyCategoryBar = React.memo(function StickyCategoryBar({ isShown, onOpen }: StickyCategoryBarProps) {
  const style = useAnimatedStyle(() => ({
    opacity: withTiming(isShown.value ? 1 : 0, FADE),
    transform: [{ translateY: withTiming(isShown.value ? 0 : AWAY, SLIDE) }],
    pointerEvents: isShown.value ? 'auto' : 'none',
  }))
  return (
    <Animated.View style={[s.bar, style]} testID="home-sticky-categories">
      {HOME_CATEGORIES.map((category) => (
        <Pressable
          key={category.id}
          testID={`home-sticky-${category.id}`}
          style={s.item}
          onPress={() => onOpen(category)}
          onPressIn={PressHaptics.tab}
          accessibilityRole="button"
          accessibilityLabel={category.label}
        >
          <MaterialCommunityIcons name={category.icon} size={20} color={Colors.primaryStrong} />
          <Text style={s.label} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {category.label}
          </Text>
        </Pressable>
      ))}
    </Animated.View>
  )
})

const s = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    height: HOME.stickyBar.height,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.page,
    ...createShadow({ color: Colors.slateHeading, offsetY: 4, opacity: 0.06, radius: 6, elevation: 3 }),
  },
  item: { minWidth: 44, height: 52, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: {
    ...Typography.micro.bold,
    color: Colors.cardBody,
    writingDirection: 'rtl',
  },
})
