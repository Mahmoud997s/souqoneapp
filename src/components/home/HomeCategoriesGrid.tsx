import React, { memo, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Platform
} from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { useAppReducedMotion } from '../../utils/listing-detail/useAppReducedMotion'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { GlassSurface, useGlassSupport, type GlassSupport } from '../navigation/glassSupport'
import { ShowableGlass } from '../chrome/ShowableGlass'
import { HOME_CATEGORIES, type HomeCategoryItem } from '../../constants/homeCategories'

type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style']

export { HOME_CATEGORIES, type HomeCategoryItem } from '../../constants/homeCategories'

const { width: SCREEN_WIDTH } = Dimensions.get('window')
export const CATEGORY_GRID_COLUMNS = 4
export const CATEGORY_GRID_GAP = 6
export const CATEGORY_GRID_PADDING_H = 16
export const CATEGORY_ICON_SIZE = 21

/**
 * Calculates item width so that `columns` tiles (4 on the old home) with gaps and padding
 * fit on any screen width.
 */
export function calculateCategoryItemWidth(
  screenWidth: number = SCREEN_WIDTH,
  columns: number = CATEGORY_GRID_COLUMNS,
): number {
  const available = screenWidth - (CATEGORY_GRID_PADDING_H * 2) - (CATEGORY_GRID_GAP * (columns - 1))
  return Math.floor(available / columns)
}

/**
 * Calculates item height with 10% reduction from width while preserving geometric harmony.
 */
export function calculateCategoryItemHeight(
  screenWidth: number = SCREEN_WIDTH,
  columns: number = CATEGORY_GRID_COLUMNS,
): number {
  return Math.round(calculateCategoryItemWidth(screenWidth, columns) * 0.9)
}

/**
 * Height a tile's content needs: padding 5 + 4, icon box 38, gap 3, label 18, border 1 + 1.
 * A narrower tile (five to a row) is never shorter than this, so nothing is cut.
 */
export const CATEGORY_TILE_CONTENT_HEIGHT = 5 + 4 + 38 + 3 + 18 + 2

export function calculateCategoryGridGap(_screenWidth: number = SCREEN_WIDTH): number {
  return CATEGORY_GRID_GAP
}

export const CATEGORY_ITEM_WIDTH = calculateCategoryItemWidth(SCREEN_WIDTH)
export const CATEGORY_ITEM_HEIGHT = calculateCategoryItemHeight(SCREEN_WIDTH)
export const CATEGORY_ITEM_SIZE = CATEGORY_ITEM_WIDTH

export interface CategoryTileProps {
  item: HomeCategoryItem
  reducedMotion: boolean
  onPress: (item: HomeCategoryItem) => void
  support?: GlassSupport
  /**
   * Set when the tile can fold away (the smart home): its glass is then turned on and
   * off whole (never faded), and it shares the effect of the SharedGlassGroup it sits in.
   */
  glassShown?: boolean
  /** Fades the icon and label while the tile folds (opacity is never put on the glass). */
  contentStyle?: AnimatedViewStyle
  /** Tile size; the old home's four-to-a-row size when left out. */
  width?: number
  height?: number
}

/** The app's category tile: glass card, icon box and label (old home and smart home). */
export const CategoryTile = memo(function CategoryTile({
  item,
  reducedMotion,
  onPress,
  support,
  glassShown,
  contentStyle,
  width = CATEGORY_ITEM_WIDTH,
  height = CATEGORY_ITEM_HEIGHT,
}: CategoryTileProps) {
  const pressed = useSharedValue(0)

  const handlePressIn = useCallback(() => {
    pressed.value = 1
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
  }, [pressed])

  const handlePressOut = useCallback(() => {
    pressed.value = 0
  }, [pressed])

  const handlePress = useCallback(() => {
    onPress(item)
  }, [onPress, item])

  const animatedCardStyle = useAnimatedStyle(() => {
    if (reducedMotion) return {}
    return {
      transform: [
        {
          scale: withSpring(pressed.value ? 0.96 : 1, {
            damping: 15,
            stiffness: 220,
          }),
        },
      ],
    }
  })

  const animatedIconStyle = useAnimatedStyle(() => {
    if (reducedMotion) return {}
    return {
      transform: [
        {
          translateY: withSpring(pressed.value ? -2 : 0, {
            damping: 15,
            stiffness: 220,
          }),
        },
      ],
    }
  })

  return (
    <View style={[s.itemWrap, { width, height }]}>
      <Pressable
        testID={`category-tile-${item.id}`}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={item.label}
        hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
        style={s.pressable}
      >
        <Animated.View
          style={[
            s.card,
            { width, height, minHeight: height },
            item.isAction && s.actionCard,
            animatedCardStyle,
          ]}
        >
          {glassShown === undefined ? (
            <GlassSurface testID={`category-tile-${item.id}`} borderRadius={14} noBorder={true} support={support} />
          ) : (
            <ShowableGlass
              testID={`category-tile-glass-${item.id}`}
              shown={glassShown}
              radius={14}
              line={false}
              washColor={BottomBarTokens.whiteWashBg}
            />
          )}
          <Animated.View testID={`icon-container-${item.id}`} style={[s.iconContainer, contentStyle]}>
            <Animated.View
              testID={`category-tile-icon-box-${item.id}`}
              style={[s.iconBox, item.isAction && s.actionIconBox, animatedIconStyle]}
            >
              <MaterialCommunityIcons
                testID="category-tile-icon"
                name={item.icon}
                size={CATEGORY_ICON_SIZE}
                color={Colors.primary}
              />
            </Animated.View>
          </Animated.View>
          <Animated.View testID="category-tile-label-box" style={[s.labelBox, contentStyle]}>
            <Text
              style={[s.label, item.isAction && s.actionLabel]}
              numberOfLines={1}
              ellipsizeMode="tail"
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {item.label}
            </Text>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </View>
  )
})

export const HomeCategoriesGrid = memo(function HomeCategoriesGrid({
  reducedMotion: reducedMotionProp,
  support: supportProp,
}: {
  reducedMotion?: boolean
  support?: GlassSupport
} = {}) {
  const hookReducedMotion = useAppReducedMotion()
  const reducedMotion = reducedMotionProp !== undefined ? reducedMotionProp : hookReducedMotion
  const hookGlass = useGlassSupport(!supportProp)
  const glass = supportProp ?? hookGlass

  const handleNavigate = useCallback((item: HomeCategoryItem) => {
    router.push(item.route as any)
  }, [])

  const topRowItems = HOME_CATEGORIES.slice(0, 4)
  const bottomRowItems = HOME_CATEGORIES.slice(4)

  return (
    <View testID="home-categories-container" style={s.container}>
      <View testID="home-categories-row-top" style={s.row}>
        {topRowItems.map((cat) => (
          <CategoryTile
            key={cat.id}
            item={cat}
            reducedMotion={reducedMotion}
            onPress={handleNavigate}
            support={glass}
          />
        ))}
      </View>
      <View testID="home-categories-row-bottom" style={[s.row, s.bottomRow]}>
        {bottomRowItems.map((cat) => (
          <CategoryTile
            key={cat.id}
            item={cat}
            reducedMotion={reducedMotion}
            onPress={handleNavigate}
            support={glass}
          />
        ))}
      </View>
    </View>
  )
})

const s = StyleSheet.create({
  container: {
    marginBottom: Spacing.space4,
    width: '100%',
    paddingHorizontal: CATEGORY_GRID_PADDING_H,
    gap: CATEGORY_GRID_GAP,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: CATEGORY_GRID_GAP,
    width: '100%',
  },
  bottomRow: {
    justifyContent: 'flex-start',
  },
  itemWrap: {
    width: CATEGORY_ITEM_WIDTH,
    height: CATEGORY_ITEM_HEIGHT,
  },
  pressable: {
    width: '100%',
    height: '100%',
  },
  card: {
    backgroundColor: 'transparent',
    borderRadius: 14,
    paddingTop: 5,
    paddingBottom: 4,
    paddingHorizontal: 2,
    width: CATEGORY_ITEM_WIDTH,
    height: CATEGORY_ITEM_HEIGHT,
    minHeight: CATEGORY_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: Colors.primaryDark,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  actionCard: {
    backgroundColor: 'transparent',
    borderColor: Colors.border,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.inputBg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconBox: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primarySoft25,
  },
  labelBox: {
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 2,
  },
  label: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: 15,
    color: Colors.text,
    textAlign: 'center',
    writingDirection: 'rtl',
    width: '100%',
  },
  actionLabel: {
    color: Colors.primary,
    fontFamily: 'Almarai_800ExtraBold',
  },
})
