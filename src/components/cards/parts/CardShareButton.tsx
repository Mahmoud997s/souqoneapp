import React from 'react'
import { Share, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { CARD_SHARE_LABEL } from '../../../utils/cardAccessibility'
import { PHOTO_BUTTON_HIT_SLOP, photoButton } from './photoButton'

interface CardShareButtonProps {
  message: string
  /** The heart is in the corner, so share stands beside it. */
  isBesideHeart: boolean
}

function share(message: string): void {
  // Closing the share sheet rejects on some phones; there is nothing to tell the user.
  Share.share({ message }).catch(() => undefined)
}

export function CardShareButton({ message, isBesideHeart }: CardShareButtonProps) {
  return (
    <TouchableOpacity
      testID="card-share"
      accessibilityRole="button"
      accessibilityLabel={CARD_SHARE_LABEL}
      onPress={() => share(message)}
      activeOpacity={0.8}
      hitSlop={PHOTO_BUTTON_HIT_SLOP}
      style={[photoButton.circle, isBesideHeart && photoButton.second]}
    >
      <Ionicons name="share-social-outline" size={18} color={Colors.cardBody} />
    </TouchableOpacity>
  )
}
