import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { PhysicalHorizontalTrack } from '../../../../components/ui/PhysicalHorizontalTrack'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES } from '../../../../constants/homeCategories'
import { createShadow } from '../../../../constants/shadows'
import { PressHaptics } from '../../../../utils/pressHaptics'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'

const FILTERS: readonly { id: HomeFeedSection; label: string }[] = [{ id: 'all', label: 'الكل' }, ...HOME_CATEGORIES]
/** The room over and under the pills. It takes the finger too. */
const ROOM = 7
const HIT_SLOP = { top: ROOM, bottom: ROOM }
const PILL_EDGE = 1
const ROW_HEIGHT = HOME.filters.textLine + 2 * (HOME.filters.paddingY + PILL_EDGE + ROOM)

interface FeedFiltersProps {
  selected: HomeFeedSection
  onSelect: (section: HomeFeedSection) => void
}

/**
 * The feed's sections. The chosen one is kept in sight, also when the row is drawn again.
 *
 * Not a ScrollView: from iOS 26 the phone blurs the top of any scroll view that stands just under
 * the clock, and that is where the row sticks. Nothing in React Native turns it off.
 */
export const FeedFilters = React.memo(function FeedFilters({ selected, onSelect }: FeedFiltersProps) {
  return (
    <PhysicalHorizontalTrack
      testID="home-filters-row"
      minHeight={ROW_HEIGHT}
      contentContainerStyle={s.row}
      focusedIndex={FILTERS.findIndex(({ id }) => id === selected)}
    >
      {FILTERS.map(({ id, label }) => {
        const isSelected = id === selected
        return (
          <Pressable
            key={id}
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
        )
      })}
    </PhysicalHorizontalTrack>
  )
})

const s = StyleSheet.create({
  row: { gap: HOME.filters.gap, paddingHorizontal: HOME.side, paddingVertical: ROOM },
  filter: {
    paddingHorizontal: HOME.filters.paddingX,
    paddingVertical: HOME.filters.paddingY,
    borderRadius: CardSystem.radius.badge,
    borderWidth: PILL_EDGE,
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
