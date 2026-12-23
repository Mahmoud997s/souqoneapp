import React from 'react'
import { StyleSheet, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { createShadow } from '../../../constants/shadows'
import { useFavoriteToggle } from '../../../features/favorites/useFavoriteToggle'
import { cardFavoriteLabel } from '../../../utils/cardAccessibility'

interface CardFavoriteButtonProps {
  entityType: string
  id: string
  title: string
  /** What the list said, until the user's favourites are read. */
  isFavorite: boolean
}

/** Reads its own state, so a tap draws this button again and not the card. */
export function CardFavoriteButton({ entityType, id, title, isFavorite: listed }: CardFavoriteButtonProps) {
  const { isFavorite, toggle } = useFavoriteToggle(entityType, id, listed, { title })
  return (
    <TouchableOpacity
      testID="card-favorite"
      accessibilityRole="button"
      accessibilityLabel={cardFavoriteLabel(isFavorite)}
      onPress={toggle}
      activeOpacity={0.8}
      hitSlop={4}
      style={s.button}
    >
      <Ionicons
        name={isFavorite ? 'heart' : 'heart-outline'}
        size={20}
        color={isFavorite ? Colors.dangerBright : Colors.cardBody}
      />
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  button: {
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
})
