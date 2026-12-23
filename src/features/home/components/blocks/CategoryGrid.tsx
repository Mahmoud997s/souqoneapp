import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES, type HomeCategory } from '../../../../constants/homeCategories'
import { HOME } from '../../homeTokens'

/** The first two sections share the first row, the cars three fifths of it; the rest share the second. */
const [CARS, SERVICES, ...REST] = HOME_CATEGORIES

interface CategoryGridProps {
  onOpen: (category: HomeCategory) => void
}

/** The sections as pictures. */
export const CategoryGrid = React.memo(function CategoryGrid({ onOpen }: CategoryGridProps) {
  return (
    <View style={s.block} testID="home-grid">
      <View style={s.largeRow}>
        <Tile category={CARS} size="large" share={3} onOpen={onOpen} />
        <Tile category={SERVICES} size="large" share={2} onOpen={onOpen} />
      </View>
      <View style={s.smallRow}>
        {REST.map((category) => (
          <Tile key={category.id} category={category} size="small" share={1} onOpen={onOpen} />
        ))}
      </View>
    </View>
  )
})

interface TileProps extends CategoryGridProps {
  category: HomeCategory
  size: 'large' | 'small'
  share: number
}

function Tile({ category, size, share, onOpen }: TileProps) {
  const isLarge = size === 'large'
  return (
    <Pressable
      testID={`home-tile-${category.id}`}
      style={({ pressed }) => [{ flex: share }, pressed && s.pressed]}
      onPress={() => onOpen(category)}
      accessibilityRole="button"
      accessibilityLabel={category.label}
    >
      <Image source={category.image} style={isLarge ? s.largePicture : s.smallPicture} contentFit="cover" accessible={false} />
      <Text
        style={[s.label, isLarge ? s.largeLabel : s.smallLabel]}
        numberOfLines={1}
        maxFontSizeMultiplier={CardSystem.maxFontScale}
      >
        {category.label}
      </Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  block: { paddingHorizontal: HOME.side, marginBottom: HOME.grid.after },
  largeRow: { flexDirection: 'row', gap: HOME.grid.large.gap },
  smallRow: { flexDirection: 'row', gap: HOME.grid.small.gap, marginTop: HOME.grid.rowGap },
  pressed: { transform: [{ scale: 0.98 }] },
  largePicture: {
    height: HOME.grid.large.height,
    borderRadius: HOME.grid.large.radius,
    backgroundColor: Colors.homeTile,
  },
  smallPicture: {
    height: HOME.grid.small.height,
    borderRadius: HOME.grid.small.radius,
    backgroundColor: Colors.homeTile,
  },
  label: {
    marginTop: HOME.grid.labelTop,
    paddingHorizontal: 4,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  largeLabel: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: HOME.grid.large.label,
    lineHeight: HOME.grid.large.labelLine,
  },
  smallLabel: {
    fontFamily: 'Almarai_700Bold',
    fontSize: HOME.grid.small.label,
    lineHeight: HOME.grid.small.labelLine,
  },
})
