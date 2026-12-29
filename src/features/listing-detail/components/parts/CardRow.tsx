import React, { useCallback } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardLink } from '../../../../components/cards/CardLink'
import type { useSimilarImpressions } from '../../hooks/useSimilarImpressions'
import { HorizontalCardRow } from '../../../../components/ui/HorizontalCardRow'
import type { UnifiedCardItem } from '../../../../types/unified-card.types'
import { TextButton } from './TextButton'
import { DETAIL, detailText } from './detailTokens'

export interface CardRowProps {
  testID: string
  title: string
  items: UnifiedCardItem[]
  onSeeAll: () => void
  /** For the similar row: which cards were seen, and which one is opened. */
  tracking?: ReturnType<typeof useSimilarImpressions>
}

const keyOf = (item: UnifiedCardItem) => item.id

/** A titled row of other ads with a way to all of them. */
export function CardRow({ testID, title, items, onSeeAll, tracking }: CardRowProps) {
  const servingId = tracking?.servingId ?? undefined
  const cardRef = tracking?.cardRef
  const renderCard = useCallback(
    (item: UnifiedCardItem, index: number) => {
      // An operator's card is drawn one way everywhere and fills what it is given, so a row gives it a width.
      const card =
        item.contactEntityType === 'OPERATOR_LISTING' ? (
          <View style={s.operator}>
            <CardLink item={item} servingId={servingId} position={index} />
          </View>
        ) : (
          <CardLink item={item} size="row" servingId={servingId} position={index} />
        )
      if (!cardRef) return card
      return (
        <View ref={cardRef(index)} testID={`${testID}-seen-${index}`} collapsable={false} style={s.seen}>
          {card}
        </View>
      )
    },
    [testID, servingId, cardRef],
  )
  return (
    <View testID={testID} style={s.block}>
      <View style={s.head}>
        <Text style={detailText.title} accessibilityRole="header">
          {title}
        </Text>
        <TextButton testID={`${testID}-all`} label="عرض الكل" icon="chevron-back" onPress={onSeeAll} />
      </View>
      <HorizontalCardRow data={items} keyOf={keyOf} renderCard={renderCard} scrollHandlers={tracking?.scrollHandlers} />
    </View>
  )
}

const s = StyleSheet.create({
  block: { gap: 4 },
  operator: { width: 320, flexGrow: 1 },
  // Every card of a row is as tall as its tallest.
  seen: { flexGrow: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: DETAIL.pageSide },
})
