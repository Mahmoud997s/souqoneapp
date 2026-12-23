import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { Colors } from '../../../constants/colors'
import { cardImageUrl } from '../../../utils/cardImageUrl'
import type { ListingCardModel } from '../model/cardModel'
import { CardText } from './CardText'

interface CardPhotoProps {
  uri: string | undefined
  /** How many photos the listing has. */
  count: number
  placeholderIcon: ListingCardModel['placeholderIcon']
}

/** The listing's first photo and how many there are, or the section's icon when there is none to show. */
export function CardPhoto({ uri, count, placeholderIcon }: CardPhotoProps) {
  // Kept with the photo it is about: a list reuses the card for another listing.
  const [failedUri, setFailedUri] = useState<string | null>(null)
  if (!uri || uri === failedUri) {
    return (
      <View testID="card-photo-placeholder" style={[StyleSheet.absoluteFill, s.placeholder]}>
        <Ionicons name={placeholderIcon} size={64} color={Colors.primaryStrong} />
      </View>
    )
  }
  return (
    <>
      <Image
        testID="card-photo"
        source={{ uri: cardImageUrl(uri, 'large') }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        recyclingKey={uri}
        cachePolicy="memory-disk"
        onError={() => setFailedUri(uri)}
      />
      <View testID="card-photo-count" style={s.count}>
        <Ionicons name="image-outline" size={14} color={Colors.white} />
        <CardText style={s.countText}>{count}</CardText>
      </View>
    </>
  )
}

const s = StyleSheet.create({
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
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 17,
    color: Colors.white,
  },
})
