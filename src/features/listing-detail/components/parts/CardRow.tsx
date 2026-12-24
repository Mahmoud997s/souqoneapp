import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardLink } from '../../../../components/cards/CardLink'
import { HorizontalCardRow } from '../../../../components/ui/HorizontalCardRow'
import type { UnifiedCardItem } from '../../../../types/unified-card.types'
import { TextButton } from './TextButton'
import { DETAIL, detailText } from './detailTokens'

export interface CardRowProps {
  testID: string
  title: string
  items: UnifiedCardItem[]
  onSeeAll: () => void
}

const keyOf = (item: UnifiedCardItem) => item.id
// An operator's card is drawn one way everywhere and fills what it is given, so a row gives it a width.
const renderCard = (item: UnifiedCardItem) =>
  item.contactEntityType === 'OPERATOR_LISTING' ? (
    <View style={s.operator}>
      <CardLink item={item} />
    </View>
  ) : (
    <CardLink item={item} size="row" />
  )

/** A titled row of other ads with a way to all of them. */
export function CardRow({ testID, title, items, onSeeAll }: CardRowProps) {
  return (
    <View testID={testID} style={s.block}>
      <View style={s.head}>
        <Text style={detailText.title} accessibilityRole="header">
          {title}
        </Text>
        <TextButton testID={`${testID}-all`} label="عرض الكل" icon="chevron-back" onPress={onSeeAll} />
      </View>
      <HorizontalCardRow data={items} keyOf={keyOf} renderCard={renderCard} />
    </View>
  )
}

const s = StyleSheet.create({
  block: { gap: 4 },
  operator: { width: 320, flexGrow: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: DETAIL.pageSide },
})
