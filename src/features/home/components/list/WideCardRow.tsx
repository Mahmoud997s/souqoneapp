import React, { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { HOME } from '../../homeTokens'
import type { HomeRow } from '../../utils/buildHomeRows'
import { HomeCard } from '../HomeCard'

/** One ad of the feed, as wide as the page: a large card, or an operator's. */
export const WideCardRow = memo(function WideCardRow({ row }: { row: Extract<HomeRow, { type: 'large' | 'operator' }> }) {
  return (
    <View style={s.row} testID={`home-row-${row.type}-${row.key}`}>
      <HomeCard listing={row.item} size="large" via="home" />
    </View>
  )
})

const s = StyleSheet.create({
  row: { paddingHorizontal: HOME.side, paddingBottom: HOME.feed.rowGap },
})
