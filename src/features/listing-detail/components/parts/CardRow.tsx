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
const renderCard = (item: UnifiedCardItem) => <CardLink item={item} size="row" />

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
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: DETAIL.pageSide },
})
