import React, { useContext } from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Image } from 'expo-image'
import { PhotoGlow } from '../../../../components/ui/motion/PhotoGlow'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES, type HomeCategory } from '../../../../constants/homeCategories'
import { HOME } from '../../homeTokens'
import { TilesGlowContext } from './HomeMotion'

/** The first two sections share the first row, the cars three fifths of it; the rest share the second. */
const [CARS, SERVICES, ...REST] = HOME_CATEGORIES
const CARS_SHARE = 0.6
const SERVICES_SHARE = 1 - CARS_SHARE

/** How wide each picture comes out on a screen this wide, for the light over it. */
function tileWidths(screenWidth: number) {
  const row = screenWidth - 2 * HOME.side
  const large = row - HOME.grid.large.gap
  return {
    cars: large * CARS_SHARE,
    services: large * SERVICES_SHARE,
    small: (row - (REST.length - 1) * HOME.grid.small.gap) / REST.length,
  }
}

interface CategoryGridProps {
  onOpen: (category: HomeCategory) => void
}

/** The sections as pictures. */
export const CategoryGrid = React.memo(function CategoryGrid({ onOpen }: CategoryGridProps) {
  const widths = tileWidths(useWindowDimensions().width)
  return (
    <View style={s.block} testID="home-grid">
      <View style={s.largeRow}>
        <Tile category={CARS} size="large" share={CARS_SHARE} width={widths.cars} onOpen={onOpen} />
        <Tile category={SERVICES} size="large" share={SERVICES_SHARE} width={widths.services} onOpen={onOpen} />
      </View>
      <View style={s.smallRow}>
        {REST.map((category) => (
          <Tile key={category.id} category={category} size="small" share={1} width={widths.small} onOpen={onOpen} />
        ))}
      </View>
    </View>
  )
})

interface TileProps extends CategoryGridProps {
  category: HomeCategory
  size: 'large' | 'small'
  /** Of its row. */
  share: number
  /** Of its picture, in points. */
  width: number
}

function Tile({ category, size, share, width, onOpen }: TileProps) {
  const isLarge = size === 'large'
  const glow = useContext(TilesGlowContext)
  return (
    <Pressable
      testID={`home-tile-${category.id}`}
      style={({ pressed }) => [{ flex: share }, pressed && s.pressed]}
      onPress={() => onOpen(category)}
      accessibilityRole="button"
      accessibilityLabel={category.label}
    >
      <View style={[s.picture, isLarge ? s.largePicture : s.smallPicture]}>
        <Image source={category.image} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        {glow && <PhotoGlow testID="home-tile-glow" progress={glow} width={width} height={HOME.grid[size].height} />}
      </View>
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
  picture: { overflow: 'hidden', backgroundColor: Colors.homeTile },
  largePicture: { height: HOME.grid.large.height, borderRadius: HOME.grid.large.radius },
  smallPicture: { height: HOME.grid.small.height, borderRadius: HOME.grid.small.radius },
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
