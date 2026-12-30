import React, { useCallback } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { LARGE_CARD_GAP } from '../../../components/cards/largeCardLayout'
import { HorizontalCardRow } from '../../../components/ui/HorizontalCardRow'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { SECTION_NAMES } from '../../../constants/sectionNames'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { MyListingCardHandlers, MyListingItem, MySection } from '../../../types/my-listings.types'
import { myListingKey } from '../../../utils/myListingKey'
import { MY_SECTIONS } from '../model/sections'
import { MyListingOwnerCard } from './MyListingOwnerCard'

const ICON_TILE = 24

interface SectionRowProps {
  section: MySection
  count: number
  items: MyListingItem[]
  onShowAll: (section: MySection) => void
  cards: MyListingCardHandlers
}

/** One section of "الكل": a row of listings that swipes, or the owner's operators under each other. */
export const SectionRow = React.memo(function SectionRow({ section, count, items, onShowAll, cards }: SectionRowProps) {
  const { onOpen, onEdit, onMenu, isBusy } = cards
  const renderCard = useCallback(
    (item: MyListingItem) => (
      <MyListingOwnerCard item={item} size="row" isBusy={isBusy(item)} onOpen={onOpen} onEdit={onEdit} onMenu={onMenu} />
    ),
    [onOpen, onEdit, onMenu, isBusy],
  )

  return (
    <View testID={`my-listings-section-${section}`}>
      <View style={s.head}>
        <View style={s.iconTile}>
          <MaterialCommunityIcons name={MY_SECTIONS[section].icon} size={14} color={Colors.primaryStrong} />
        </View>
        <Text style={s.title} maxFontSizeMultiplier={CardSystem.maxFontScale} accessibilityRole="header">
          {SECTION_NAMES[section]}
        </Text>
        <View style={s.badge}>
          <Text style={s.badgeText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {count}
          </Text>
        </View>
        <Pressable
          testID={`my-listings-section-${section}-all`}
          style={s.all}
          onPress={() => onShowAll(section)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`عرض الكل، ${SECTION_NAMES[section]}`}
        >
          <Text style={s.allText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            عرض الكل
          </Text>
          <Ionicons name="arrow-back-outline" size={14} color={Colors.primaryStrong} />
        </Pressable>
      </View>

      {section === 'operators' ? (
        <View style={s.operators}>
          {items.map((item) => (
            <React.Fragment key={myListingKey(item)}>{renderCard(item)}</React.Fragment>
          ))}
        </View>
      ) : (
        <HorizontalCardRow data={items} keyOf={myListingKey} renderCard={renderCard} />
      )}
    </View>
  )
})

const s = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space4,
    marginBottom: Spacing.space2,
  },
  iconTile: {
    width: ICON_TILE,
    height: ICON_TILE,
    borderRadius: Radius.sm,
    backgroundColor: Colors.paleMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...Typography.title.heavy, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  badge: {
    paddingHorizontal: Spacing.space2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  badgeText: { ...Typography.tiny.bold, color: Colors.cardSecondary },
  all: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space1, marginStart: 'auto' },
  allText: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
  operators: { paddingHorizontal: Spacing.space4, gap: LARGE_CARD_GAP },
})
