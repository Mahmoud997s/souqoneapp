import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { cardImageUrl } from '../../../utils/cardImageUrl'
import type { CardSize } from '../cardSize'
import type { ListingCardModel } from '../model/cardModel'
import { CardText } from './CardText'

interface CardPhotoProps {
  uri: string | undefined
  /** How many photos the listing has. */
  count: number
  placeholderIcon: ListingCardModel['placeholderIcon']
  size: CardSize
  /** The owner's listing that others do not see. */
  isFaded: boolean
}

/** The listing's first photo, with how many there are on a large card, or the section's icon when there is none to show. */
export function CardPhoto({ uri, count, placeholderIcon, size, isFaded }: CardPhotoProps) {
  // Kept with the photo it is about: a list reuses the card for another listing.
  const [failedUri, setFailedUri] = useState<string | null>(null)
  const fade = isFaded && s.faded
  if (!uri || uri === failedUri) {
    return (
      <View testID="card-photo-placeholder" style={[StyleSheet.absoluteFill, s.placeholder, fade]}>
        <Ionicons name={placeholderIcon} size={PLACEHOLDER_ICON_SIZE[size]} color={Colors.primaryStrong} />
      </View>
    )
  }
  return (
    <>
      <Image
        testID="card-photo"
        source={{ uri: cardImageUrl(uri, size === 'large' ? 'large' : 'small') }}
        style={[StyleSheet.absoluteFill, fade]}
        contentFit="cover"
        recyclingKey={uri}
        cachePolicy="memory-disk"
        onError={() => setFailedUri(uri)}
      />
      {size === 'large' && (
        <View testID="card-photo-count" style={s.count}>
          <Ionicons name="image-outline" size={14} color={Colors.white} />
          <CardText style={s.countText}>{count}</CardText>
        </View>
      )}
    </>
  )
}

const PLACEHOLDER_ICON_SIZE: Record<CardSize, number> = { large: 64, row: 48, featured: 48, small: 40 }

const s = StyleSheet.create({
  faded: {
    opacity: 0.5,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
  count: {
    position: 'absolute',
    bottom: 10,
    end: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: Colors.scrimDark60,
  },
  countText: {
    ...Typography.tiny.bold,
    color: Colors.white,
  },
})
