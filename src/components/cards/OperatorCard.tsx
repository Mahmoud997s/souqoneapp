import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useAuthStore } from '../../store/authStore'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { listingCardAccessibilityLabel } from '../../utils/cardAccessibility'
import { isOwnListing } from '../../utils/isOwnListing'
import { useCardPressFeedback } from '../ui/cardPressFeedback'
import { getOperatorCardModel } from './model/operatorCardModel'
import { operatorCardLayout } from './operatorCardLayout'
import { CardFavoriteButton } from './parts/CardFavoriteButton'
import { DRAWN_ONLY } from './parts/drawnOnly'
import { OperatorChips } from './parts/OperatorChips'
import { OperatorContactRow } from './parts/OperatorContactRow'
import { OperatorTopRow } from './parts/OperatorTopRow'

export interface OperatorCardProps {
  item: UnifiedCardItem
  /** Keep it the same function between draws, or the card is drawn again with its list. */
  onPress: () => void
  /** My listings: what the owner can do, in place of the heart and the contact buttons. */
  ownerActions?: React.ReactNode
}

/**
 * The operator's card everywhere in the app (his drawing, Dec 22). It is pressed like ListingCard:
 * one button lies under everything, and the heart and the contact buttons are buttons of their own.
 */
export const OperatorCard = React.memo(function OperatorCard({ item, onPress, ownerActions }: OperatorCardProps) {
  const viewerId = useAuthStore((s) => s.user?.id)
  const pressFeedback = useCardPressFeedback()
  const model = getOperatorCardModel(item)
  // The server refuses a heart or a call from the ad's own owner.
  const isForOthers = !ownerActions && !isOwnListing(item, viewerId)

  return (
    <View testID="operator-card" style={operatorCardLayout.card}>
      <Pressable
        testID="operator-card-open"
        accessibilityRole="button"
        accessibilityLabel={listingCardAccessibilityLabel({
          title: model.name,
          priceLabel: model.priceLabel,
          place: model.place,
          status: model.unavailableLabel,
        })}
        onPress={onPress}
        {...pressFeedback}
        style={StyleSheet.absoluteFill}
      />
      <View {...DRAWN_ONLY}>
        <OperatorTopRow model={model} isVerified={item.isVerified === true} hasHeart={isForOthers} />
        <OperatorChips
          chips={model.chips}
          isOnline={item.isOnline === true}
          unavailableLabel={model.unavailableLabel}
        />
      </View>
      {isForOthers && (
        <>
          <OperatorContactRow id={item.id} name={model.name} hasWhatsApp={item.whatsappEnabled === true} />
          <CardFavoriteButton
            entityType="OPERATOR_LISTING"
            id={item.id}
            title={model.name}
            isFavorite={item.isFavorite === true}
            look="row"
          />
        </>
      )}
      {ownerActions && <View style={s.ownerActions}>{ownerActions}</View>}
    </View>
  )
})

const s = StyleSheet.create({
  ownerActions: {
    marginTop: 10,
  },
})
