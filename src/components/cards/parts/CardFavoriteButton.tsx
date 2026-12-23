import React from 'react'
import { StyleSheet, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { useFavoriteToggle } from '../../../features/favorites/useFavoriteToggle'
import { cardFavoriteLabel } from '../../../utils/cardAccessibility'
import { useHeartPulse } from '../../ui/motion/useHeartPulse'
import { PHOTO_BUTTON_HIT_SLOP, photoButton } from './photoButton'

interface CardFavoriteButtonProps {
  entityType: string
  id: string
  title: string
  /** What the list said, until the user's favourites are read. */
  isFavorite: boolean
  /** On the photo of each size of card, or beside the operator's name. */
  look?: keyof typeof LOOKS
}

/** Reads its own state, so a tap draws this button again and not the card. */
export function CardFavoriteButton({ entityType, id, title, isFavorite: listed, look = 'photo' }: CardFavoriteButtonProps) {
  const { isFavorite, toggle } = useFavoriteToggle(entityType, id, listed, { title })
  const heart = useHeartPulse()
  const { button, iconSize, emptyColor, hitSlop } = LOOKS[look]
  const onPress = () => {
    toggle()
    heart.pulse(!isFavorite)
  }
  return (
    <TouchableOpacity
      testID="card-favorite"
      accessibilityRole="button"
      accessibilityLabel={cardFavoriteLabel(isFavorite)}
      onPress={onPress}
      activeOpacity={0.8}
      hitSlop={hitSlop}
      style={button}
    >
      <Animated.View style={heart.style}>
        <Ionicons
          name={isFavorite ? 'heart' : 'heart-outline'}
          size={iconSize}
          color={isFavorite ? Colors.dangerBright : emptyColor}
        />
      </Animated.View>
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  onSmallPhoto: {
    top: 8,
    end: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  onRowPhoto: {
    top: 10,
    end: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  onFeaturedPhoto: {
    top: 10,
    end: 10,
  },
  inRow: {
    position: 'absolute',
    top: 17,
    end: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardSoftSurface,
  },
})

/** Each is pressed 44 wide or more, however small it is drawn. */
const LOOKS = {
  photo: { button: photoButton.circle, iconSize: 20, emptyColor: Colors.cardBody, hitSlop: PHOTO_BUTTON_HIT_SLOP },
  rowPhoto: { button: [photoButton.circle, s.onRowPhoto], iconSize: 18, emptyColor: Colors.cardBody, hitSlop: 6 },
  featuredPhoto: { button: [photoButton.circle, s.onFeaturedPhoto], iconSize: 20, emptyColor: Colors.cardBody, hitSlop: 4 },
  smallPhoto: { button: [photoButton.circle, s.onSmallPhoto], iconSize: 18, emptyColor: Colors.cardBody, hitSlop: 6 },
  row: { button: s.inRow, iconSize: 16, emptyColor: Colors.cardBody, hitSlop: 7 },
} as const
