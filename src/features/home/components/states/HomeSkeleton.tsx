import React from 'react'
import { StyleSheet, useWindowDimensions, View, type DimensionValue } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { FEATURED_CARD_RADIUS, FEATURED_CARD_WIDTH, FEATURED_PHOTO_HEIGHT } from '../../../../components/cards/featuredCardLayout'
import { PERSON_BANNER } from '../../../../components/ui/personBannerLayout'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { Shine } from '../../../../components/states/Shine'

const RINGS = [1, 2, 3, 4, 5, 6]
const TILES = [1, 2, 3, 4]
const CARDS = [1, 2]

/** The whole page under its header while the first ads come: the shapes of its first parts, and one light over them. */
export function HomeSkeleton() {
  return (
    <Shine>
      <View testID="home-feed-skeleton" accessible accessibilityLabel={HOME_FEED_TEXTS.loading}>
        <View style={s.rings}>
          {RINGS.map((ring) => (
            <View key={ring} style={s.ring}>
              <View style={s.circle} />
              <Bar width={38} height={10} />
            </View>
          ))}
        </View>
        <BannerShape />
        <View style={s.largeTiles}>
          <Tile look={HOME.grid.large} share={3} />
          <Tile look={HOME.grid.large} share={2} />
        </View>
        <View style={s.smallTiles}>
          {TILES.map((tile) => (
            <Tile key={tile} look={HOME.grid.small} share={1} />
          ))}
        </View>
        <View style={s.title}>
          <Bar width={88} height={17} />
        </View>
        <View style={s.cards}>
          {CARDS.map((card) => (
            <CardShape key={card} />
          ))}
        </View>
      </View>
    </Shine>
  )
}

function Bar({ width, height }: { width: DimensionValue; height: number }) {
  return <View style={[s.fill, s.bar, { width, height }]} />
}

function Photo({ height, radius }: { height: number; radius: number }) {
  return (
    <View style={[s.fill, s.photo, { height, borderRadius: radius }]}>
      <Ionicons name="image-outline" size={28} color={Colors.homeLoadingIcon} />
    </View>
  )
}

function BannerShape() {
  const { width } = useWindowDimensions()
  return (
    <View style={[s.fill, s.banner, { width: width * HOME.banner.widthShare }]}>
      <View style={[s.bannerLine, { width: 150, height: 14 }]} />
      <View style={[s.bannerLine, { width: 110, height: 10 }]} />
      <View style={[s.bannerLine, s.bannerButton]} />
    </View>
  )
}

function Tile({ look, share }: { look: { height: number; radius: number }; share: number }) {
  return (
    <View style={[s.tile, { flex: share }]}>
      <Photo height={look.height} radius={look.radius} />
      <Bar width={46} height={11} />
    </View>
  )
}

function CardShape() {
  return (
    <View style={s.card}>
      <Photo height={FEATURED_PHOTO_HEIGHT} radius={0} />
      <View style={s.cardWords}>
        <Bar width={84} height={17} />
        <Bar width={150} height={12} />
        <Bar width={110} height={10} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  fill: { backgroundColor: Colors.homeLoading },
  bar: { borderRadius: 6 },
  photo: { alignItems: 'center', justifyContent: 'center' },
  rings: {
    flexDirection: 'row',
    gap: HOME.rings.gap,
    paddingHorizontal: HOME.side,
    paddingTop: HOME.rings.top,
    paddingBottom: HOME.rings.bottom,
    marginBottom: HOME.rings.after,
    borderBottomWidth: 1,
    borderBottomColor: Colors.homeEdge,
    overflow: 'hidden',
  },
  ring: { alignItems: 'center', gap: HOME.rings.labelGap },
  circle: {
    width: HOME.rings.size,
    height: HOME.rings.size,
    borderRadius: HOME.rings.size / 2,
    backgroundColor: Colors.homeLoading,
  },
  banner: {
    height: PERSON_BANNER.height,
    marginHorizontal: HOME.side,
    borderRadius: PERSON_BANNER.radius,
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: PERSON_BANNER.side,
  },
  bannerLine: { borderRadius: 6, backgroundColor: Colors.whiteAlpha70 },
  bannerButton: { width: 110, height: PERSON_BANNER.action, borderRadius: PERSON_BANNER.action / 2 },
  // The banner's dots stand in this room when the page comes.
  largeTiles: {
    flexDirection: 'row',
    gap: HOME.grid.large.gap,
    marginTop: HOME.banner.dotsTop + HOME.banner.dot + HOME.banner.after,
    paddingHorizontal: HOME.side,
  },
  smallTiles: {
    flexDirection: 'row',
    gap: HOME.grid.small.gap,
    marginTop: HOME.grid.rowGap,
    paddingHorizontal: HOME.side,
  },
  tile: { gap: 8 },
  title: { marginTop: HOME.grid.after, marginBottom: 12, paddingHorizontal: HOME.side },
  cards: { flexDirection: 'row', gap: HOME.quickPicks.gap, paddingHorizontal: HOME.side, overflow: 'hidden' },
  card: {
    width: FEATURED_CARD_WIDTH,
    borderRadius: FEATURED_CARD_RADIUS,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  cardWords: { gap: 10, padding: 10 },
})
