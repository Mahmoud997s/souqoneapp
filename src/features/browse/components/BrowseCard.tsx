import React, { memo, useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { ListingCard } from '../../../components/cards/ListingCard'
import { OperatorCard } from '../../../components/cards/OperatorCard'
import { LARGE_CARD_GAP } from '../../../components/cards/largeCardLayout'
import { detailRoute } from '../../../navigation/listingRoutes'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { BROWSE } from '../browseTokens'

/** One ad of the list, or one operator. It opens its own page. */
export const BrowseCard = memo(function BrowseCard({ item }: { item: UnifiedCardItem }) {
  const { id, contactEntityType } = item
  const Card = contactEntityType === 'OPERATOR_LISTING' ? OperatorCard : ListingCard
  const open = useCallback(() => router.push(detailRoute(contactEntityType, id)), [contactEntityType, id])
  return (
    <View style={s.row}>
      <Card item={item} onPress={open} />
    </View>
  )
})

const s = StyleSheet.create({ row: { paddingHorizontal: BROWSE.side, paddingBottom: LARGE_CARD_GAP } })
