import React from 'react'
import { StyleSheet, Text, View, type DimensionValue } from 'react-native'
import { Image } from 'expo-image'
import { useSharedValue } from 'react-native-reanimated'
import { Shine } from '../../../../components/states/Shine'
import { DETAIL_BAR } from '../../../../constants/bottomBarTokens'
import { Colors } from '../../../../constants/colors'
import type { CardPreview } from '../../../../store/cardPreviewStore'
import type { DetailSection, DetailSubject, LoadingCard } from '../../model/detailSection'
import { BottomBar } from '../bars/BottomBar'
import { ProfileFrame, ProfilePicture } from '../blocks/ProfileBlock'
import { DetailHeader } from '../hero/DetailHeader'
import { ProfileCover } from '../hero/ProfileCover'
import { BlockCard } from '../parts/BlockCard'
import { DETAIL, detailText } from '../parts/detailTokens'

/** The bars that stand for a card's words, as widths and heights. */
const BARS: Record<Exclude<LoadingCard, 'summary' | 'profile'>, readonly (readonly [DimensionValue, number])[]> = {
  facts: [['100%', 40]],
  availability: [['45%', 16], ['60%', 12]],
  description: [['30%', 16], ['95%', 12], ['80%', 12]],
  specs: [['35%', 16], ['100%', 52], ['100%', 52]],
  certificates: [['40%', 16], ['100%', 40], ['100%', 40]],
}

function Bar({ width, height = 12 }: { width: DimensionValue; height?: number }) {
  return <View style={[s.shape, { width, height }]} />
}

function Cover({ cover, imageUrl }: { cover: DetailSubject['cover']; imageUrl?: string }) {
  if (cover === 'profile') return <ProfileCover />
  if (!imageUrl) return <View style={[s.hero, s.shape]} testID="detail-loading-photo" />
  return <Image source={{ uri: imageUrl }} style={s.hero} contentFit="cover" cachePolicy="memory-disk" />
}

function SummaryCard({ preview }: { preview: CardPreview | null }) {
  return (
    <BlockCard testID="detail-loading-summary">
      {preview ? (
        <>
          <Text style={detailText.title}>{preview.title}</Text>
          <Text style={s.price}>{preview.priceLabel}</Text>
        </>
      ) : (
        <>
          <Bar width="70%" height={18} />
          <Bar width="40%" height={24} />
        </>
      )}
      <Bar width="55%" />
    </BlockCard>
  )
}

function ProfileCard({ preview }: { preview: CardPreview | null }) {
  return (
    <ProfileFrame testID="detail-loading-profile" picture={<ProfilePicture imageUrl={preview?.imageUrl ?? null} />}>
      {preview ? <Text style={detailText.title}>{preview.title}</Text> : <Bar width="50%" height={18} />}
      <Bar width="35%" />
      <View style={s.stats}>
        {[0, 1, 2].map((stat) => (
          <View key={stat} style={s.stat}>
            <Bar width={34} height={17} />
            <Bar width={52} height={10} />
          </View>
        ))}
      </View>
      <Bar width="40%" />
    </ProfileFrame>
  )
}

function LoadingCardView({ card, preview }: { card: LoadingCard; preview: CardPreview | null }) {
  if (card === 'summary') return <SummaryCard preview={preview} />
  if (card === 'profile') return <ProfileCard preview={preview} />
  return (
    <BlockCard testID={`detail-loading-${card}`}>
      {BARS[card].map(([width, height], index) => (
        <Bar key={index} width={width} height={height} />
      ))}
    </BlockCard>
  )
}

export interface DetailSkeletonPageProps {
  kind: DetailSection
  preview: CardPreview | null
  onBack: () => void
}

/**
 * The page while it loads, in the order of its cards. What the pressed card already showed is shown
 * at once: its photo, title and price.
 */
export function DetailSkeletonPage({ kind, preview, onBack }: DetailSkeletonPageProps) {
  const still = useSharedValue(0)
  const { cover, noun } = kind.subject
  return (
    <View style={s.page} testID="detail-loading" accessibilityLabel={`جار تحميل ${noun}`}>
      <Shine>
        <Cover cover={cover} imageUrl={preview?.imageUrl} />
        <View style={s.cards}>
          {kind.loading.map((card) => (
            <LoadingCardView key={card} card={card} preview={preview} />
          ))}
        </View>
      </Shine>
      <View style={s.foot}>
        <BottomBar testID="detail-loading-bar">
          <View style={[s.button, s.shape]} />
          <View style={[s.button, s.shape]} />
        </BottomBar>
      </View>
      <DetailHeader title="" scrollY={still} heroHeight={cover === 'profile' ? DETAIL.coverHeight : DETAIL.heroHeight} onBack={onBack} />
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.page },
  hero: { width: '100%', height: DETAIL.heroHeight },
  shape: { backgroundColor: Colors.homeLoading, borderRadius: 6 },
  cards: { gap: DETAIL.cardGap, paddingVertical: DETAIL.cardGap },
  price: { ...detailText.title, color: Colors.primaryStrong },
  stats: { alignSelf: 'stretch', flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  foot: { position: 'absolute', start: 0, end: 0, bottom: 0, backgroundColor: Colors.page },
  button: { flex: 1, height: DETAIL_BAR.button, borderRadius: 17 },
})
