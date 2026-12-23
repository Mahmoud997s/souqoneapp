import React, { memo, useCallback, useMemo } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { CardSystem } from '../../../../constants/cardSystem'
import { operatorSlideWidth } from '../../../../components/cards/operatorCardLayout'
import type { HomeFeedCardItem, HomeFeedStripEntry, HomeFeedStripItem } from '../../api/homeFeedTypes'
import type { HomeRow } from '../../utils/buildHomeRows'
import type { ImpressionEntry } from '../../events/homeImpressions'
import { useHomeFeedPositions, useSliderImpressions } from '../../events/useSliderImpressions'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { HomeFeedCard, mapHomeCard } from '../HomeFeedCard'

/** The large card's photo: the listing cards' full-width height (prototype .lc-img, 180). */
export const LARGE_IMAGE_HEIGHT = CardSystem.fullWidthHeight
/** The feed's side padding and the gap between its cards (prototype: px-3, gap-2.5). */
export const FEED_SIDE_PADDING = 12
export const FEED_GAP = 10
/** The gap between the cards of a slider (prototype .mc-row, Dec 14). */
const SLIDER_GAP = 9
/** The slider title's icon (prototype .mc-strip-icon). */
const SLIDER_ICON_SIZE = 15

export const HomeLargeRow = memo(function HomeLargeRow({ row }: { row: Extract<HomeRow, { type: 'large' }> }) {
  const { item } = row
  return (
    <View style={s.row} testID={`home-row-large-${item.key}`}>
      <HomeFeedCard entityType={item.entityType} id={item.id} card={item.card} size="large" imageHeight={LARGE_IMAGE_HEIGHT} />
    </View>
  )
})

/**
 * G3: the listing the user just published, on top of their own home, under the line
 * "إعلانك اتنشر". The card is the same card the feed draws.
 */
export const HomeOwnRow = memo(function HomeOwnRow({ row }: { row: Extract<HomeRow, { type: 'own' }> }) {
  const { item } = row
  return (
    <View style={s.row} testID="home-row-own">
      <View style={s.ownLine} accessible accessibilityRole="text">
        <Ionicons name="checkmark-circle" size={14} color={Colors.primary} />
        <Text style={s.ownText} maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={1}>
          {HOME_FEED_TEXTS.ownPublished}
        </Text>
      </View>
      <HomeFeedCard
        entityType={item.entityType}
        id={item.id}
        card={item.card}
        size="large"
        imageHeight={LARGE_IMAGE_HEIGHT}
      />
    </View>
  )
})

/** An operator in the operators section: one full-width card. */
export const HomeOperatorRow = memo(function HomeOperatorRow({ row }: { row: Extract<HomeRow, { type: 'operator' }> }) {
  const { item } = row
  return (
    <View style={s.row} testID={`home-row-operator-${item.key}`}>
      <HomeFeedCard entityType={item.entityType} id={item.id} card={item.card} size="large" />
    </View>
  )
})

export const HomePairRow = memo(function HomePairRow({ row }: { row: Extract<HomeRow, { type: 'pair' }> }) {
  const [a, b] = row.items
  return (
    <View style={[s.row, s.pair]} testID={`home-row-pair-${a.key}`}>
      <View style={s.half}>
        <HomeFeedCard entityType={a.entityType} id={a.id} card={a.card} size="small" />
      </View>
      <View style={s.half}>{b ? <HomeFeedCard entityType={b.entityType} id={b.id} card={b.card} size="small" /> : null}</View>
    </View>
  )
})

interface SliderSectionProps<T> {
  testID: string
  /** The row's key, for its impressions. */
  rowKey: string
  /** One entry per card, in the order of the cards (plan 6.4). */
  impressions: readonly ImpressionEntry[]
  icon: React.ReactNode
  title: string
  /** Next to the title, e.g. how many operators are online now. */
  titleExtra?: React.ReactNode
  /** The slider's cards, in order. */
  data: readonly T[]
  keyOf: (item: T) => string
  /** Draws one card; kept the same function across renders so reused cells are not redrawn. */
  renderCard: (item: T) => React.ReactElement
}

/** The space between two slider cards (the old row's gap). */
function SliderGap() {
  return <View style={s.sliderGap} />
}

/**
 * The home's slider section (prototype "خدمات بالقرب منك", "مختارات سريعة", "مشغلين معدات"):
 * a framed box with an icon, the title and the swipe hint, then one horizontal row of cards.
 * The row is a recycling list: only the cards near the screen are drawn, and a card
 * swiped away is reused for the next one instead of being drawn again.
 */
function HomeSliderSection<T>({
  testID,
  rowKey,
  impressions,
  icon,
  title,
  titleExtra,
  data,
  keyOf,
  renderCard,
}: SliderSectionProps<T>) {
  const { cardRef, scrollHandlers } = useSliderImpressions(rowKey, impressions)
  const renderItem = useCallback(
    ({ item, index }: { item: T; index: number }) => (
      <View ref={cardRef(index)} collapsable={false}>
        {renderCard(item)}
      </View>
    ),
    [cardRef, renderCard],
  )
  const keyExtractor = useCallback((item: T) => keyOf(item), [keyOf])
  return (
    <View style={s.sliderRow} testID={testID}>
      <View style={s.slider}>
        <View style={s.sliderHeader}>
          <View style={s.sliderTitleWrap}>
            {icon}
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.sliderTitle} numberOfLines={1}>
              {title}
            </Text>
            {titleExtra}
          </View>
          <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.swipeHint}>{HOME_FEED_TEXTS.swipeHint}</Text>
        </View>
        <FlashList
          horizontal
          data={data as T[]}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ItemSeparatorComponent={SliderGap}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.sliderContent}
          style={s.sliderScroll}
          scrollEventThrottle={16}
          {...scrollHandlers}
        />
      </View>
    </View>
  )
}

const stripKey = (e: HomeFeedStripEntry) => `${e.entityType}:${e.id}`

const STRIP_ICONS: Record<HomeFeedStripItem['strip']['type'], { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  nearby_services: { name: 'location-outline', color: Colors.primary },
  quick_picks: { name: 'flame-outline', color: Colors.warning },
}

/** A server strip: micro cards; the nearby services strip adds each card's place. */
export const HomeStripRow = memo(function HomeStripRow({ row }: { row: Extract<HomeRow, { type: 'strip' }> }) {
  const { strip } = row
  const icon = STRIP_ICONS[strip.type] ?? STRIP_ICONS.quick_picks
  const showLocation = strip.type === 'nearby_services'
  const impressions = useMemo<ImpressionEntry[]>(
    () => strip.items.map((e, position) => ({ entityType: e.entityType, id: e.id, position, source: 'home_strip' })),
    [strip.items],
  )
  const renderCard = useCallback(
    (entry: HomeFeedStripEntry) => (
      <HomeFeedCard
        entityType={entry.entityType}
        id={entry.id}
        card={entry.card}
        size="micro"
        showLocation={showLocation}
        feedSource="home_strip"
      />
    ),
    [showLocation],
  )
  return (
    <HomeSliderSection
      testID={`home-row-strip-${row.key}`}
      rowKey={row.key}
      impressions={impressions}
      icon={<Ionicons name={icon.name} size={SLIDER_ICON_SIZE} color={icon.color} />}
      title={strip.title}
      data={strip.items}
      keyOf={stripKey}
      renderCard={renderCard}
    />
  )
})

/** Online is read through the operator mapper, the same field the card's own online pill shows. */
const onlineCount = (items: readonly HomeFeedCardItem[]) =>
  items.filter((i) => mapHomeCard(i.entityType, i.card)?.isOnline === true).length

const operatorKey = (item: HomeFeedCardItem) => item.key

function OperatorSlide({ item }: { item: HomeFeedCardItem }) {
  const { width } = useWindowDimensions()
  return (
    <View testID="home-operator-slide" style={{ width: operatorSlideWidth(width) }}>
      <HomeFeedCard entityType={item.entityType} id={item.id} card={item.card} size="large" />
    </View>
  )
}

const renderOperatorCard = (item: HomeFeedCardItem) => <OperatorSlide item={item} />

/** "مشغلين معدات": every operator of the mixed home in one slider (approved preview, Dec 13). */
export const HomeOperatorsRow = memo(function HomeOperatorsRow({ row }: { row: Extract<HomeRow, { type: 'operators' }> }) {
  const positions = useHomeFeedPositions()
  const online = useMemo(() => onlineCount(row.items), [row.items])
  const impressions = useMemo<ImpressionEntry[]>(
    () =>
      row.items.map((i) => ({ entityType: i.entityType, id: i.id, position: positions?.get(i.key) ?? 0, source: 'home' })),
    [row.items, positions],
  )
  return (
    <HomeSliderSection
      testID={`home-row-operators-${row.key}`}
      rowKey={row.key}
      impressions={impressions}
      icon={<MaterialCommunityIcons name="hard-hat" size={SLIDER_ICON_SIZE} color={Colors.primary} />}
      title={HOME_FEED_TEXTS.operatorsTitle}
      titleExtra={
        online > 0 ? (
          <View style={s.onlinePill} testID="home-operators-online">
            <View style={s.onlineDot} />
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.onlineText}>{HOME_FEED_TEXTS.operatorsOnline(online)}</Text>
          </View>
        ) : null
      }
      data={row.items}
      keyOf={operatorKey}
      renderCard={renderOperatorCard}
    />
  )
})

const s = StyleSheet.create({
  row: { paddingHorizontal: FEED_SIDE_PADDING, paddingBottom: FEED_GAP },
  ownLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 },
  ownText: {
    flexShrink: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 16,
    color: Colors.primary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  pair: { flexDirection: 'row', alignItems: 'stretch', gap: FEED_GAP },
  half: { flex: 1 },
  sliderRow: { paddingHorizontal: FEED_SIDE_PADDING, paddingTop: 4, paddingBottom: 4 + FEED_GAP },
  slider: {
    backgroundColor: Colors.white,
    borderRadius: CardSystem.radius.outer,
    ...CardSystem.styles.border,
    padding: 10,
    overflow: 'hidden',
  },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 9,
  },
  sliderTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  sliderTitle: {
    flexShrink: 1,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 12,
    lineHeight: 17,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  swipeHint: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
  // The cards scroll to the box's edges: the scroll view takes back the box's side padding.
  sliderScroll: { marginHorizontal: -10 },
  sliderContent: { paddingHorizontal: 10, paddingBottom: 2 },
  sliderGap: { width: SLIDER_GAP },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 18,
    paddingHorizontal: 7,
    borderRadius: CardSystem.radius.badge,
    backgroundColor: Colors.paleMint,
  },
  onlineDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: Colors.primary },
  onlineText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 9.5,
    lineHeight: 14,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
})
