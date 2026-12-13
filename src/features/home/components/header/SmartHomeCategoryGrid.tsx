import React from 'react'
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { SMART_HOME_CATEGORIES, activeCategoryId, type SmartHomeCategory } from '../../utils/homeCategories'
import { foldProgress, tileFold } from '../../utils/homeHeaderMotion'
import { useWorkletFlag } from './SmartHomeHeader'

const COLS = 5
const GAP = 6
const SIDE = 12
const ACTION_BORDER = Colors.primarySoft25

export interface SmartHomeCategoryGridProps {
  motionY: SharedValue<number>
  gridHeight: SharedValue<number>
  section: HomeFeedSection
  onPress: (category: SmartHomeCategory) => void
}

/**
 * The page's category grid (prototype "hc-grid"): five to a row; once the
 * header has closed, the tiles fold away one after another while the same
 * entries drop into the header tabs.
 */
export function SmartHomeCategoryGrid({ motionY, gridHeight, section, onPress }: SmartHomeCategoryGridProps) {
  const { width } = useWindowDimensions()
  const tileW = Math.floor((width - SIDE * 2 - GAP * (COLS - 1)) / COLS)
  const activeId = activeCategoryId(section)
  const fold = useDerivedValue(() => foldProgress(motionY.value, gridHeight.value))

  return (
    <View
      style={s.grid}
      onLayout={(e) => {
        gridHeight.value = e.nativeEvent.layout.height
      }}
      testID="smart-home-category-grid"
    >
      {SMART_HOME_CATEGORIES.map((c, i) => (
        <Tile key={c.id} category={c} index={i} width={tileW} active={c.id === activeId} fold={fold} onPress={onPress} />
      ))}
    </View>
  )
}

function Tile({
  category,
  index,
  width,
  active,
  fold,
  onPress,
}: {
  category: SmartHomeCategory
  index: number
  width: number
  active: boolean
  fold: SharedValue<number>
  onPress: (category: SmartHomeCategory) => void
}) {
  const style = useAnimatedStyle(() => {
    const k = tileFold(fold.value, index)
    return { opacity: 1 - k, transform: [{ translateY: -18 * k }, { scale: 1 - 0.32 * k }] }
  })
  const live = useWorkletFlag(() => {
    'worklet'
    return tileFold(fold.value, index) <= 0.5
  }, true)

  return (
    <Animated.View style={[{ width }, style]} pointerEvents={live ? 'auto' : 'none'}>
      <Pressable
        onPress={() => onPress(category)}
        style={({ pressed }) => [s.tile, active && s.tileActive, pressed && s.pressed]}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={category.label}
        testID={`smart-home-tile-${category.id}`}
      >
        {active ? <View pointerEvents="none" style={s.ring} /> : null}
        <View style={[s.iconBox, category.isAction && s.iconBoxAction, active && s.iconBoxActive]}>
          <MaterialCommunityIcons name={category.icon} size={18} color={Colors.primary} />
        </View>
        <Text style={[s.label, category.isAction && s.labelAction]} numberOfLines={1}>
          {category.label}
        </Text>
      </Pressable>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    paddingHorizontal: SIDE,
    marginBottom: 14,
  },
  tile: {
    height: 62,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.whiteAlpha78,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 5,
    paddingHorizontal: 2,
    paddingBottom: 4,
    shadowColor: Colors.slateHeading,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  tileActive: { borderColor: Colors.primary },
  // Prototype: a 1px brand ring just outside the 1px brand border (absolute children sit inside the border).
  ring: { position: 'absolute', top: -2, bottom: -2, start: -2, end: -2, borderRadius: 16, borderWidth: 1, borderColor: Colors.primary },
  pressed: { transform: [{ scale: 0.96 }] },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: Colors.inputBg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  iconBoxAction: { backgroundColor: Colors.white, borderColor: ACTION_BORDER },
  iconBoxActive: { backgroundColor: Colors.paleMint, borderColor: ACTION_BORDER },
  label: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 10.5,
    lineHeight: 16,
    color: Colors.text,
    textAlign: 'center',
  },
  labelAction: { fontFamily: 'Almarai_800ExtraBold', color: Colors.primary },
})
