import React, { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'
import { cardImageUrl } from '../../utils/cardImageUrl'

/** The first letter of a name, kept whole when it is a surrogate pair. */
export function firstLetter(name: string): string {
  const first = Array.from(name.trim())[0]
  return first ?? ''
}

export interface CardAvatarProps {
  name: string
  uri?: string | null
  /** Diameter in points. */
  size: number
  /** testIDs become `${testIDPrefix}-photo` and `${testIDPrefix}-initial`. */
  testIDPrefix: string
}

/** The letter style that fits an avatar of this size. */
function initialStyleFor(size: number) {
  if (size < 20) return s.initialXs
  if (size < 32) return s.initialSm
  return s.initialLg
}

/**
 * A person's photo on a card, or the first letter of their name on mint when
 * there is no photo or it fails to load. Shared by listing cards and the
 * operator card so both draw a person the same way.
 */
export function CardAvatar({ name, uri, size, testIDPrefix }: CardAvatarProps) {
  // Kept with the photo it is about: a list reuses the avatar for another person.
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null)
  const sizeStyle = { width: size, height: size, borderRadius: size / 2 }
  const photo = typeof uri === 'string' ? uri.trim() : ''
  if (photo.length > 0 && photo !== failedPhoto) {
    return (
      <Image
        testID={`${testIDPrefix}-photo`}
        source={{ uri: cardImageUrl(photo, 'avatar') }}
        style={[s.avatar, sizeStyle]}
        contentFit="cover"
        recyclingKey={photo}
        cachePolicy="memory-disk"
        onError={() => setFailedPhoto(photo)}
      />
    )
  }
  return (
    <View testID={`${testIDPrefix}-initial`} style={[s.avatar, s.initialBox, sizeStyle]}>
      <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={initialStyleFor(size)}>{firstLetter(name)}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  avatar: {
    flexShrink: 0,
    backgroundColor: Colors.surfaceAlt,
  },
  initialBox: {
    backgroundColor: Colors.paleMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialXs: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 9,
    lineHeight: 12,
    color: Colors.primary,
  },
  initialSm: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.primary,
  },
  initialLg: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: 22,
    color: Colors.primary,
  },
})
