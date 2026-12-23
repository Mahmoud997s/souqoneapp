import React from 'react'
import { StyleSheet, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated from 'react-native-reanimated'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { createShadow } from '../../../constants/shadows'
import { useFavoriteToggle } from '../../../features/favorites/useFavoriteToggle'
import { cardFavoriteLabel } from '../../../utils/cardAccessibility'
import { useHeartPulse } from '../../ui/motion/useHeartPulse'

interface CardFavoriteButtonProps {
  entityType: string
  id: string
  title: string
  /** What the list said, until the user's favourites are read. */
  isFavorite: boolean
  /** On the photo of each size of card, or beside the operator's wage. */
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
  onPhoto: {
    position: 'absolute',
    top: 12,
    end: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    ...createShadow({ color: Colors.shadowBlack, offsetY: 1, opacity: 0.05, radius: 1, elevation: 1 }),
  },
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
    ...CardSystem.styles.glassActionButton,
    position: 'absolute',
    top: 17,
    end: 10,
  },
})

/** Each is pressed 44 wide or more, however small it is drawn. */
const LOOKS = {
  photo: { button: s.onPhoto, iconSize: 20, emptyColor: Colors.cardBody, hitSlop: 4 },
  rowPhoto: { button: [s.onPhoto, s.onRowPhoto], iconSize: 18, emptyColor: Colors.cardBody, hitSlop: 6 },
  featuredPhoto: { button: [s.onPhoto, s.onFeaturedPhoto], iconSize: 20, emptyColor: Colors.cardBody, hitSlop: 4 },
  smallPhoto: { button: [s.onPhoto, s.onSmallPhoto], iconSize: 18, emptyColor: Colors.cardBody, hitSlop: 6 },
  row: { button: s.inRow, iconSize: 16, emptyColor: Colors.primaryStrong, hitSlop: 9 },
} as const
