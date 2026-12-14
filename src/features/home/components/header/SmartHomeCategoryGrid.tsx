import React from 'react'
import { StyleSheet, useWindowDimensions } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { Spacing } from '../../../../constants/spacing'
import { HOME_CATEGORIES, type HomeCategoryItem } from '../../../../constants/homeCategories'
import {
  CATEGORY_GRID_GAP,
  CATEGORY_GRID_PADDING_H,
  CATEGORY_TILE_CONTENT_HEIGHT,
  CategoryTile,
  calculateCategoryItemHeight,
  calculateCategoryItemWidth,
} from '../../../../components/home/HomeCategoriesGrid'
import { SharedGlassGroup } from '../../../../components/chrome/SharedGlass'
import { useAppReducedMotion } from '../../../../utils/listing-detail/useAppReducedMotion'
import { foldProgress, tileFold } from '../../utils/homeHeaderMotion'
import { useWorkletFlag } from './SmartHomeHeader'

/** Five to a row on the smart home; everything else about the tile is the app's own. */
export const SMART_HOME_GRID_COLUMNS = 5

export interface SmartHomeCategoryGridProps {
  motionY: SharedValue<number>
  gridHeight: SharedValue<number>
  onPress: (category: HomeCategoryItem) => void
}

/**
 * The page's category grid: the app's category tiles, five to a row. The tiles keep
 * the app glass but share one effect (SharedGlassGroup) instead of one per tile.
 * Once the header has closed, the tiles fold away one after another while the same
 * entries drop into the header tabs. Each tile opens its section's page.
 */
export function SmartHomeCategoryGrid({ motionY, gridHeight, onPress }: SmartHomeCategoryGridProps) {
  const { width } = useWindowDimensions()
  const reducedMotion = useAppReducedMotion()
  const tileW = calculateCategoryItemWidth(width, SMART_HOME_GRID_COLUMNS)
  const tileH = Math.max(calculateCategoryItemHeight(width, SMART_HOME_GRID_COLUMNS), CATEGORY_TILE_CONTENT_HEIGHT)
  const fold = useDerivedValue(() => foldProgress(motionY.value, gridHeight.value))

  return (
    <SharedGlassGroup
      style={s.grid}
      onLayout={(e) => {
        gridHeight.value = e.nativeEvent.layout.height
      }}
      testID="smart-home-category-grid"
    >
      {HOME_CATEGORIES.map((c, i) => (
        <FoldingTile
          key={c.id}
          index={i}
          fold={fold}
          item={c}
          reducedMotion={reducedMotion}
          onPress={onPress}
          width={tileW}
          height={tileH}
        />
      ))}
    </SharedGlassGroup>
  )
}

/**
 * Folds one tile away as the header tabs come in; it takes taps only while mostly
 * shown. The tile moves and shrinks by transform; its icon and label fade, and its
 * glass turns off whole at the half-way point (glass under a fading parent breaks).
 */
function FoldingTile({
  index,
  fold,
  item,
  reducedMotion,
  onPress,
  width,
  height,
}: {
  index: number
  fold: SharedValue<number>
  item: HomeCategoryItem
  reducedMotion: boolean
  onPress: (category: HomeCategoryItem) => void
  width: number
  height: number
}) {
  const style = useAnimatedStyle(() => {
    const k = tileFold(fold.value, index)
    return { transform: [{ translateY: -18 * k }, { scale: 1 - 0.32 * k }] }
  })
  const contentStyle = useAnimatedStyle(() => ({ opacity: 1 - tileFold(fold.value, index) }))
  const live = useWorkletFlag(() => {
    'worklet'
    return tileFold(fold.value, index) <= 0.5
  }, true)

  return (
    <Animated.View style={style} pointerEvents={live ? 'auto' : 'none'} testID={`smart-home-tile-fold-${index}`}>
      <CategoryTile
        item={item}
        reducedMotion={reducedMotion}
        onPress={onPress}
        glassShown={live}
        contentStyle={contentStyle}
        width={width}
        height={height}
      />
    </Animated.View>
  )
}

const s = StyleSheet.create({
  // The old home grid's spacing: 16 at the sides, 6 between tiles and rows.
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CATEGORY_GRID_GAP,
    paddingHorizontal: CATEGORY_GRID_PADDING_H,
    marginBottom: Spacing.space4,
  },
})
