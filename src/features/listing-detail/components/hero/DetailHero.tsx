import React, { useState } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ImageGallery } from '../../../../components/listing-detail/ImageGallery'
import { Colors } from '../../../../constants/colors'
import { GALLERY_CATEGORY_ICONS, type GalleryCategory } from '../../../../constants/listing-detail/galleryCategory'
import type { GalleryImage } from '../../../../types/listingDetail.types'
import { DETAIL, detailText } from '../parts/detailTokens'

const REQUEST_HEIGHT = 230

export interface DetailHeroProps {
  images: GalleryImage[]
  category: GalleryCategory
  /** Someone asking to buy or rent has no photo to show, and the page says so. */
  isRequest: boolean
  onOpen: (index: number) => void
}

export const DetailHero = React.memo(function DetailHero({ images, category, isRequest, onOpen }: DetailHeroProps) {
  const { width } = useWindowDimensions()
  const [index, setIndex] = useState(0)
  if (isRequest && images.length === 0) {
    return (
      <View style={s.request} testID="detail-request-hero">
        <Ionicons name={GALLERY_CATEGORY_ICONS[category]} size={56} color={Colors.primaryStrong} />
        <Text style={detailText.muted}>طلب شراء بدون صور</Text>
      </View>
    )
  }
  return (
    <ImageGallery
      images={images}
      index={index}
      onIndexChange={setIndex}
      onPressImage={onOpen}
      aspectRatio={width / DETAIL.heroHeight}
      category={category}
    />
  )
})

const s = StyleSheet.create({
  request: { height: REQUEST_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.cardMintSurface },
})
