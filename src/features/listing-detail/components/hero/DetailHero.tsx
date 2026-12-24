import React, { useState } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import type { GalleryCategory } from '../../../../constants/listing-detail/galleryCategory'
import type { GalleryImage } from '../../../../types/listingDetail.types'
import { DETAIL, detailText } from '../parts/detailTokens'
import { DetailGallery } from './DetailGallery'
import { RequestHero } from './RequestHero'

export interface DetailHeroProps {
  images: GalleryImage[]
  category: GalleryCategory
  /** Said in place of the photos by a request that has none. Null on an ad that offers something. */
  requestLabel: string | null
  /** Said over the photos of an ad that is done with. */
  closedLabel: string | null
  onOpen: (index: number) => void
}

export const DetailHero = React.memo(function DetailHero({ images, category, requestLabel, closedLabel, onOpen }: DetailHeroProps) {
  const { width } = useWindowDimensions()
  const [index, setIndex] = useState(0)
  return (
    <View>
      {requestLabel && images.length === 0 ? (
        <RequestHero label={requestLabel} />
      ) : (
        <DetailGallery
          images={images}
          index={index}
          onIndexChange={setIndex}
          onPressImage={onOpen}
          aspectRatio={width / DETAIL.heroHeight}
          category={category}
          hasScrims
        />
      )}
      {closedLabel ? (
        <View style={s.closed} pointerEvents="none" testID="detail-closed-overlay">
          <View style={s.pill}>
            <Ionicons name="lock-closed-outline" size={16} color={Colors.white} />
            <Text style={s.word}>{closedLabel}</Text>
          </View>
        </View>
      ) : null}
    </View>
  )
})

const s = StyleSheet.create({
  closed: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.scrimDark45,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 100,
    backgroundColor: Colors.scrimSlate85,
  },
  word: { ...detailText.title, color: Colors.white },
})
