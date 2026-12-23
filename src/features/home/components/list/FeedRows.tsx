import React, { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { HOME } from '../../homeTokens'
import type { HomeRow } from '../../utils/buildHomeRows'
import { HomeCard } from '../HomeCard'

/** One card as wide as the page: a large one, or an operator's. */
export const WideCardRow = memo(function WideCardRow({ row }: { row: Extract<HomeRow, { type: 'large' | 'operator' }> }) {
  return (
    <View style={s.row} testID={`home-row-${row.type}-${row.key}`}>
      <HomeCard listing={row.item} size="large" via="home" />
    </View>
  )
})

export const PairRow = memo(function PairRow({ row }: { row: Extract<HomeRow, { type: 'pair' }> }) {
  const [first, second] = row.items
  return (
    <View style={[s.row, s.pair]} testID={`home-row-${row.key}`}>
      <HomeCard listing={first} size="small" via="home" />
      <HomeCard listing={second} size="small" via="home" />
    </View>
  )
})

const s = StyleSheet.create({
  row: { paddingHorizontal: HOME.side, paddingBottom: HOME.feed.rowGap },
  pair: { flexDirection: 'row', gap: HOME.feed.pairGap },
})
