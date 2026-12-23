import React, { useCallback, useEffect, useRef } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type LayoutRectangle } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES } from '../../../../constants/homeCategories'
import { createShadow } from '../../../../constants/shadows'
import { useAppReducedMotion } from '../../../../utils/listing-detail/useAppReducedMotion'
import { PressHaptics } from '../../../../utils/pressHaptics'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'
import { scrollToMiddle } from '../../utils/horizontalScroll'

const FILTERS: readonly { id: HomeFeedSection; label: string }[] = [{ id: 'all', label: 'الكل' }, ...HOME_CATEGORIES]
/** The pills are 33 high, and the room over and under them in the row takes the finger too. */
const HIT_SLOP = { top: 7, bottom: 7 }

interface FeedFiltersProps {
  selected: HomeFeedSection
  onSelect: (section: HomeFeedSection) => void
}

/** The feed's sections. The chosen one is kept in sight, also when the row is drawn again. */
export const FeedFilters = React.memo(function FeedFilters({ selected, onSelect }: FeedFiltersProps) {
  const row = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const places = useRef(new Map<HomeFeedSection, LayoutRectangle>())
  const viewWidth = useRef(0)
  const contentWidth = useRef(0)
  const reduceMotion = useAppReducedMotion()

  const showSelected = useCallback(
    (animated: boolean) => {
      const place = places.current.get(selected)
      if (!place || !viewWidth.current || !contentWidth.current) return
      row.current?.scrollTo({ x: scrollToMiddle(place, viewWidth.current, contentWidth.current), animated })
    },
    [selected],
  )
  useEffect(() => showSelected(!reduceMotion), [showSelected, reduceMotion])

  // The first sizes come one by one, in no set order.
  const onPlace = (id: HomeFeedSection, { nativeEvent }: LayoutChangeEvent) => {
    places.current.set(id, nativeEvent.layout)
    if (id === selected) showSelected(false)
  }
  const onViewLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    viewWidth.current = nativeEvent.layout.width
    showSelected(false)
  }
  const onContentSizeChange = (width: number) => {
    contentWidth.current = width
    showSelected(false)
  }

  return (
    <ScrollView
      ref={row}
      testID="home-filters-row"
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.row}
      onLayout={onViewLayout}
      onContentSizeChange={onContentSizeChange}
    >
      {FILTERS.map(({ id, label }) => {
        const isSelected = id === selected
        return (
          <View key={id} onLayout={(event) => onPlace(id, event)}>
            <Pressable
              testID={`home-filter-${id}`}
              style={[s.filter, isSelected && s.filterSelected]}
              onPress={() => onSelect(id)}
              onPressIn={PressHaptics.tab}
              hitSlop={HIT_SLOP}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={label}
            >
              <Text style={[s.label, isSelected && s.labelSelected]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
                {label}
              </Text>
            </Pressable>
          </View>
        )
      })}
    </ScrollView>
  )
})

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: HOME.filters.gap, paddingHorizontal: HOME.side, paddingVertical: 7 },
  filter: {
    paddingHorizontal: HOME.filters.paddingX,
    paddingVertical: HOME.filters.paddingY,
    borderRadius: CardSystem.radius.badge,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  filterSelected: {
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.primaryStrong,
    ...createShadow({ color: Colors.shadowBlack, offsetY: 1, opacity: 0.05, radius: 1, elevation: 1 }),
  },
  label: {
    fontFamily: 'Almarai_700Bold',
    fontSize: HOME.filters.text,
    lineHeight: HOME.filters.textLine,
    color: Colors.cardBody,
    writingDirection: 'rtl',
  },
  labelSelected: { color: Colors.white },
})
