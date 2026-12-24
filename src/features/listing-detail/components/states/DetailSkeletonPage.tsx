import React from 'react'
import { StyleSheet, Text, View, type DimensionValue } from 'react-native'
import { Image } from 'expo-image'
import { useSharedValue } from 'react-native-reanimated'
import { Shine } from '../../../../components/states/Shine'
import { DETAIL_BAR } from '../../../../constants/bottomBarTokens'
import { Colors } from '../../../../constants/colors'
import type { CardPreview } from '../../../../store/cardPreviewStore'
import { BottomBar } from '../bars/BottomBar'
import { DetailHeader } from '../hero/DetailHeader'
import { BlockCard } from '../parts/BlockCard'
import { DETAIL, detailText } from '../parts/detailTokens'

function Bar({ width, height = 12 }: { width: DimensionValue; height?: number }) {
  return <View style={[s.shape, { width, height }]} />
}

/**
 * The page while it loads, in the order of its cards. What the pressed card already showed is shown
 * at once: its photo, title and price.
 */
export function DetailSkeletonPage({ preview, onBack }: { preview: CardPreview | null; onBack: () => void }) {
  const still = useSharedValue(0)
  return (
    <View style={s.page} testID="detail-loading" accessibilityLabel="جار تحميل الإعلان">
      <Shine>
        {preview?.imageUrl ? (
          <Image source={{ uri: preview.imageUrl }} style={s.hero} contentFit="cover" cachePolicy="memory-disk" />
        ) : (
          <View style={[s.hero, s.shape]} />
        )}
        <View style={s.cards}>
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
          <BlockCard testID="detail-loading-facts">
            <Bar width="100%" height={40} />
          </BlockCard>
          <BlockCard testID="detail-loading-description">
            <Bar width="30%" height={16} />
            <Bar width="95%" />
            <Bar width="80%" />
          </BlockCard>
          <BlockCard testID="detail-loading-specs">
            <Bar width="35%" height={16} />
            <Bar width="100%" height={52} />
            <Bar width="100%" height={52} />
          </BlockCard>
        </View>
      </Shine>
      <View style={s.foot}>
        <BottomBar testID="detail-loading-bar">
          <View style={[s.button, s.shape]} />
          <View style={[s.button, s.shape]} />
        </BottomBar>
      </View>
      <DetailHeader title="" scrollY={still} onBack={onBack} />
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.page },
  hero: { width: '100%', height: DETAIL.heroHeight },
  shape: { backgroundColor: Colors.homeLoading, borderRadius: 6 },
  cards: { gap: DETAIL.cardGap, paddingVertical: DETAIL.cardGap },
  price: { ...detailText.title, color: Colors.primaryStrong },
  foot: { position: 'absolute', start: 0, end: 0, bottom: 0, backgroundColor: Colors.page },
  button: { flex: 1, height: DETAIL_BAR.button, borderRadius: 17 },
})
