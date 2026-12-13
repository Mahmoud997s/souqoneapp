import React, { memo } from 'react'
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { router } from 'expo-router'
import { Colors } from '../../../../constants/colors'
import { Spacing } from '../../../../constants/spacing'
import type { HomeFeedStripEntry, HomeFeedStripItem } from '../../api/homeFeedTypes'
import type { HomeRow } from '../../utils/buildHomeRows'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { HomeFeedCard } from '../HomeFeedCard'

export const LARGE_IMAGE_HEIGHT = 210
export const SMALL_IMAGE_HEIGHT = 120
export const STRIP_CARD_WIDTH = 200
export const STRIP_IMAGE_HEIGHT = 110

export const HomeLargeRow = memo(function HomeLargeRow({ row }: { row: Extract<HomeRow, { type: 'large' }> }) {
  const { item } = row
  return (
    <View style={s.row} testID={`home-row-large-${item.key}`}>
      <HomeFeedCard entityType={item.entityType} id={item.id} card={item.card} size="large" imageHeight={LARGE_IMAGE_HEIGHT} />
    </View>
  )
})

/** An operator: one full-width row card (the card draws its own bottom gap). */
export const HomeOperatorRow = memo(function HomeOperatorRow({ row }: { row: Extract<HomeRow, { type: 'operator' }> }) {
  const { item } = row
  return (
    <View style={s.operatorRow} testID={`home-row-operator-${item.key}`}>
      <HomeFeedCard entityType={item.entityType} id={item.id} card={item.card} size="large" imageHeight={LARGE_IMAGE_HEIGHT} />
    </View>
  )
})

export const HomePairRow = memo(function HomePairRow({ row }: { row: Extract<HomeRow, { type: 'pair' }> }) {
  const [a, b] = row.items
  return (
    <View style={[s.row, s.pair]} testID={`home-row-pair-${a.key}`}>
      <View style={s.half}>
        <HomeFeedCard entityType={a.entityType} id={a.id} card={a.card} size="small" imageHeight={SMALL_IMAGE_HEIGHT} />
      </View>
      <View style={s.half}>
        {b ? <HomeFeedCard entityType={b.entityType} id={b.id} card={b.card} size="small" imageHeight={SMALL_IMAGE_HEIGHT} /> : null}
      </View>
    </View>
  )
})

const stripKey = (e: HomeFeedStripEntry) => `${e.entityType}:${e.id}`

/** Where "see all" goes for each strip type. Strips never carry a link the app follows blindly. */
const STRIP_SEE_ALL: Record<HomeFeedStripItem['strip']['type'], string | null> = {
  nearby_services: '/services',
  quick_picks: null,
}

export const HomeStripRow = memo(function HomeStripRow({ row }: { row: Extract<HomeRow, { type: 'strip' }> }) {
  const { strip } = row
  const seeAll = STRIP_SEE_ALL[strip.type]
  return (
    <View style={s.strip} testID={`home-row-strip-${row.key}`}>
      <View style={s.stripHeader}>
        <Text style={s.stripTitle} numberOfLines={1}>
          {strip.title}
        </Text>
        {seeAll ? (
          <TouchableOpacity onPress={() => router.push(seeAll as any)} accessibilityRole="button" hitSlop={8}>
            <Text style={s.seeAll}>{HOME_FEED_TEXTS.seeAll}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <FlatList
        horizontal
        data={strip.items}
        keyExtractor={stripKey}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.stripContent}
        ItemSeparatorComponent={StripGap}
        renderItem={({ item }) => (
          <View style={{ width: STRIP_CARD_WIDTH }}>
            <HomeFeedCard entityType={item.entityType} id={item.id} card={item.card} size="small" imageHeight={STRIP_IMAGE_HEIGHT} />
          </View>
        )}
      />
    </View>
  )
})

function StripGap() {
  return <View style={{ width: Spacing.space3 }} />
}

const s = StyleSheet.create({
  row: { paddingHorizontal: Spacing.space4, paddingBottom: Spacing.space3 },
  operatorRow: { paddingHorizontal: Spacing.space4 },
  pair: { flexDirection: 'row', gap: Spacing.space3 },
  half: { flex: 1 },
  strip: { paddingBottom: Spacing.space4 },
  stripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.space4,
    marginBottom: Spacing.space2,
  },
  stripTitle: { flex: 1, fontSize: 16, fontFamily: 'Almarai_700Bold', color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  seeAll: { fontSize: 13, fontFamily: 'Almarai_400Regular', color: Colors.primary },
  stripContent: { paddingHorizontal: Spacing.space4 },
})
