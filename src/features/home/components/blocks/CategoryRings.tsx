import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { IconRing } from '../../../../components/ui/IconRing'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES, type HomeCategory } from '../../../../constants/homeCategories'
import { HOME } from '../../homeTokens'

interface CategoryRingsProps {
  onOpen: (category: HomeCategory) => void
}

/** The sections as round icons in one row that swipes. */
export const CategoryRings = React.memo(function CategoryRings({ onOpen }: CategoryRingsProps) {
  return (
    <View style={s.block} testID="home-rings">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
        {HOME_CATEGORIES.map((category) => (
          <Pressable
            key={category.id}
            testID={`home-ring-${category.id}`}
            style={({ pressed }) => [s.item, pressed && s.pressed]}
            onPress={() => onOpen(category)}
            accessibilityRole="button"
            accessibilityLabel={category.label}
          >
            <IconRing icon={category.icon} size={HOME.rings.size} iconSize={HOME.rings.icon} edge={HOME.rings.edge} />
            <Text style={s.label} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {category.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
})

const s = StyleSheet.create({
  block: {
    paddingTop: HOME.rings.top,
    paddingBottom: HOME.rings.bottom,
    marginBottom: HOME.rings.after,
    borderBottomWidth: 1,
    borderBottomColor: Colors.homeEdge,
  },
  row: { flexDirection: 'row', gap: HOME.rings.gap, paddingHorizontal: HOME.side },
  item: { width: HOME.rings.size, alignItems: 'center', gap: HOME.rings.labelGap },
  pressed: { transform: [{ scale: 0.95 }] },
  label: {
    ...HOME.rings.label,
    color: Colors.cardTitle,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
})
