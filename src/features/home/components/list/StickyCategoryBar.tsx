import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES, type HomeCategory } from '../../../../constants/homeCategories'
import { PressHaptics } from '../../../../utils/pressHaptics'
import { StickyBar, type StickyBarProps } from './StickyBar'

interface StickyCategoryBarProps extends StickyBarProps {
  onOpen: (category: HomeCategory) => void
}

/** The sections at the top of the screen, once their pictures have scrolled away. */
export const StickyCategoryBar = React.memo(function StickyCategoryBar({ isShown, onOpen }: StickyCategoryBarProps) {
  return (
    <StickyBar isShown={isShown} testID="home-sticky-categories">
      <View style={s.row}>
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
      </View>
    </StickyBar>
  )
})

const s = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 8 },
  item: { minWidth: 44, height: 52, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 10,
    lineHeight: 15,
    color: Colors.cardBody,
    writingDirection: 'rtl',
  },
})
