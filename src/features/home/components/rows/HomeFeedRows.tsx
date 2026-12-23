import React, { memo, useCallback, useMemo } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { CardSystem } from '../../../../constants/cardSystem'
import { operatorSlideWidth } from '../../../../components/cards/operatorCardLayout'
import type { HomeFeedListing } from '../../api/homeFeedTypes'
import type { HomeRow, HomeStripName } from '../../utils/buildHomeRows'
import type { ImpressionEntry } from '../../events/homeImpressions'
import { useSliderImpressions } from '../../events/useSliderImpressions'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { HomeFeedCard } from '../HomeFeedCard'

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

interface SliderSectionProps {
  testID: string
  /** The row's key, for its impressions. */
  rowKey: string
  icon: React.ReactNode
  title: string
  /** Next to the title, e.g. how many operators are online now. */
  titleExtra?: React.ReactNode
  /** The slider's listings, in order. */
  items: readonly HomeFeedListing[]
  /** Draws one card; kept the same function across renders so reused cells are not redrawn. */
  renderCard: (listing: HomeFeedListing) => React.ReactElement
}

/** The space between two slider cards (the old row's gap). */
function SliderGap() {
  return <View style={s.sliderGap} />
}

const listingKey = (listing: HomeFeedListing) => listing.key

/**
 * One of the home's modules (prototype "خدمات بالقرب منك", "مختارات سريعة", "مشغلين معدات"):
 * a framed box with an icon, the title and the swipe hint, then one horizontal row of cards.
 * The row is a recycling list: only the cards near the screen are drawn, and a card
 * swiped away is reused for the next one instead of being drawn again.
 */
function HomeSliderSection({ testID, rowKey, icon, title, titleExtra, items, renderCard }: SliderSectionProps) {
  // A module's cards are counted inside it: the feed's places start after the modules (contract section 7).
  const impressions = useMemo<ImpressionEntry[]>(
    () => items.map(({ entityType, id }, position) => ({ entityType, id, position, source: 'home_strip' })),
    [items],
  )
  const { cardRef, scrollHandlers } = useSliderImpressions(rowKey, impressions)
  const renderItem = useCallback(
    ({ item, index }: { item: HomeFeedListing; index: number }) => (
      <View ref={cardRef(index)} collapsable={false}>
        {renderCard(item)}
      </View>
    ),
    [cardRef, renderCard],
  )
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
          data={items}
          renderItem={renderItem}
          keyExtractor={listingKey}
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

const STRIP_ICONS: Record<HomeStripName, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  nearbyServices: { name: 'location-outline', color: Colors.primary },
  quickPicks: { name: 'flame-outline', color: Colors.warning },
}

/** A strip of micro cards; the nearby services add each card's place. */
export const HomeStripRow = memo(function HomeStripRow({ row }: { row: Extract<HomeRow, { type: 'strip' }> }) {
  const icon = STRIP_ICONS[row.strip]
  const showLocation = row.strip === 'nearbyServices'
  const renderCard = useCallback(
    ({ entityType, id, card }: HomeFeedListing) => (
      <HomeFeedCard entityType={entityType} id={id} card={card} size="micro" showLocation={showLocation} feedSource="home_strip" />
    ),
    [showLocation],
  )
  return (
    <HomeSliderSection
      testID={`home-row-${row.key}`}
      rowKey={row.key}
      icon={<Ionicons name={icon.name} size={SLIDER_ICON_SIZE} color={icon.color} />}
      title={HOME_FEED_TEXTS.modules[row.strip]}
      items={row.items}
      renderCard={renderCard}
    />
  )
})

function OperatorSlide({ entityType, id, card }: HomeFeedListing) {
  const { width } = useWindowDimensions()
  return (
    <View testID="home-operator-slide" style={{ width: operatorSlideWidth(width) }}>
      <HomeFeedCard entityType={entityType} id={id} card={card} size="large" feedSource="home_strip" />
    </View>
  )
}

const renderOperatorCard = (listing: HomeFeedListing) => <OperatorSlide {...listing} />

/** "مشغلين معدات": the best operators available for work, in one slider (approved preview, Dec 13). */
export const HomeOperatorsRow = memo(function HomeOperatorsRow({ row }: { row: Extract<HomeRow, { type: 'operators' }> }) {
  return (
    <HomeSliderSection
      testID="home-row-operators"
      rowKey={row.key}
      icon={<MaterialCommunityIcons name="hard-hat" size={SLIDER_ICON_SIZE} color={Colors.primary} />}
      title={HOME_FEED_TEXTS.modules.operators}
      titleExtra={
        row.online > 0 ? (
          <View style={s.onlinePill} testID="home-operators-online">
            <View style={s.onlineDot} />
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.onlineText}>{HOME_FEED_TEXTS.operatorsOnline(row.online)}</Text>
          </View>
        ) : null
      }
      items={row.items}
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
