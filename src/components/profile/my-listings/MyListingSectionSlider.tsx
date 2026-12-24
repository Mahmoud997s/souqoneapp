import React, { useCallback } from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import type { ListingSectionConfig } from '../../../constants/myListingsSections'
import { Radius } from '../../../constants/radius'
import { SECTION_NAMES } from '../../../constants/sectionNames'
import { Spacing } from '../../../constants/spacing'
import type { MyListingCardHandlers, MyListingItem } from '../../../types/my-listings.types'
import { myListingKey } from '../../../utils/myListingKey'
import { LARGE_CARD_GAP } from '../../cards/largeCardLayout'
import { HorizontalCardRow } from '../../ui/HorizontalCardRow'
import { MyListingOwnerCard } from './MyListingOwnerCard'

interface MyListingSectionSliderProps {
  config: ListingSectionConfig
  items: MyListingItem[]
  onSelectCategory: (categoryId: string) => void
  cards: MyListingCardHandlers
}

/** One section of "الكل": a row of listings that swipes, or the owner's operators under each other. */
export function MyListingSectionSlider({ config, items, onSelectCategory, cards }: MyListingSectionSliderProps) {
  const { onOpen, onEdit, onMenu, isBusy } = cards
  const renderCard = useCallback(
    (item: MyListingItem) => (
      <MyListingOwnerCard
        item={item}
        size="row"
        isBusy={isBusy(item)}
        onOpen={onOpen}
        onEdit={onEdit}
        onMenu={onMenu}
      />
    ),
    [onOpen, onEdit, onMenu, isBusy],
  )

  return (
    <View style={s.section} testID="my-listing-section-slider">
      {/* ── Section Header ── */}
      <View style={s.sectionHeader} testID="my-listing-section-header">
        <View style={s.titleRow}>
          <View style={s.iconWrap} testID="my-listing-section-icon-box">
            <MaterialCommunityIcons name={config.icon} size={16} color={Colors.primary} />
          </View>
          <Text style={s.sectionTitle}>{SECTION_NAMES[config.categoryId]}</Text>

          {/* Count Badge */}
          <View style={s.countBadge}>
            <Text style={s.countText}>{items.length}</Text>
          </View>
        </View>

        {/* See All Button -> Switches to this category tab */}
        <TouchableOpacity
          style={s.seeAllBtn}
          onPress={() => onSelectCategory(config.categoryId)}
          activeOpacity={0.8}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={s.seeAllText}>عرض الكل</Text>
          <Ionicons name="arrow-back-outline" size={13} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {config.entityType === 'operator' ? (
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
}

const s = StyleSheet.create({
  section: {
    marginBottom: Spacing.space5,
  },
  operators: {
    paddingHorizontal: Spacing.space4,
    gap: LARGE_CARD_GAP,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.space4,
    marginBottom: Spacing.space3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.md,
    backgroundColor: Colors.paleMint,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: 22,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  countBadge: {
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  countText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 14,
    color: Colors.textMuted,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 12,
    backgroundColor: Colors.paleMint,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  seeAllText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primary,
    textAlign: 'center',
    writingDirection: 'rtl',
    paddingTop: 1,
  },
})
