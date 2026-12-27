import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'
import { useAuthStore } from '../../store/authStore'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { listingCardAccessibilityLabel } from '../../utils/cardAccessibility'
import { isOwnListing } from '../../utils/isOwnListing'
import { factsWithAvailability, getOperatorCardModel } from './model/operatorCardModel'
import { operatorCardLayout } from './operatorCardLayout'
import { CardFavoriteButton } from './parts/CardFavoriteButton'
import { CardSpecsLine } from './parts/CardSpecsLine'
import { CardText } from './parts/CardText'
import { DRAWN_ONLY } from './parts/drawnOnly'
import { OperatorContactButtons } from './parts/OperatorContactButtons'
import { OperatorPrice } from './parts/OperatorPrice'
import { OperatorTopRow } from './parts/OperatorTopRow'
import { OwnerCardFooter, OwnerHiddenReason, type CardOwner } from './parts/OwnerCardFooter'
import { OwnerStatusDot } from './parts/OwnerStatusMark'

export interface OperatorCardProps {
  item: UnifiedCardItem
  /** Keep it the same function between draws, or the card is drawn again with its list. */
  onPress: () => void
  /** My listings: whether they take work and the owner's buttons in the last row, and the wage in the heart's place. */
  owner?: CardOwner
}

/** The dot on the photo, in words for a screen reader. */
const ONLINE_LABEL = 'متصل الحين'

/**
 * The operator's card everywhere in the app, in the large card's look. It is pressed like ListingCard:
 * one button lies under everything, and the heart and the contact buttons are buttons of their own.
 */
export const OperatorCard = React.memo(function OperatorCard({ item, onPress, owner }: OperatorCardProps) {
  const viewerId = useAuthStore((s) => s.user?.id)
  const model = getOperatorCardModel(item)
  const isOnline = item.isOnline === true
  // The server refuses a heart or a call from the ad's own owner.
  const isForOthers = !owner && !isOwnListing(item, viewerId)

  return (
    <View testID="operator-card" style={operatorCardLayout.card}>
      <Pressable
        testID="operator-card-open"
        accessibilityRole="button"
        accessibilityLabel={listingCardAccessibilityLabel({
          title: model.name,
          priceLabel: model.priceLabel,
          place: model.place,
          status: owner ? owner.state.status.label : (model.unavailableLabel ?? (isOnline ? ONLINE_LABEL : null)),
        })}
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      />
      <View {...DRAWN_ONLY}>
        <OperatorTopRow model={model} isVerified={item.isVerified === true} isOnline={isOnline} hasHeart={isForOthers}>
          {owner && <OperatorPrice {...model} />}
        </OperatorTopRow>
        <View testID="operator-facts" style={operatorCardLayout.facts}>
          <CardSpecsLine specs={owner ? model.facts : factsWithAvailability(model)} />
        </View>
      </View>
      {owner?.state.hiddenReason && <OwnerHiddenReason reason={owner.state.hiddenReason} size="large" />}
      <View testID="operator-last-row" style={operatorCardLayout.lastRow} pointerEvents="box-none">
        {owner ? (
          <View style={s.owner} pointerEvents="box-none">
            <OwnerCardFooter owner={owner} title={model.name} size="large">
              <View style={s.status}>
                <OwnerStatusDot tone={owner.state.status.tone} />
                <CardText testID="owner-status" style={s.statusWords}>{owner.state.status.label}</CardText>
              </View>
            </OwnerCardFooter>
          </View>
        ) : (
          <View testID="operator-price-side" style={operatorCardLayout.priceSide} {...DRAWN_ONLY}>
            <OperatorPrice {...model} />
          </View>
        )}
        {isForOthers && <OperatorContactButtons id={item.id} name={model.name} />}
      </View>
      {isForOthers && (
        <CardFavoriteButton
          entityType="OPERATOR_LISTING"
          id={item.id}
          title={model.name}
          isFavorite={item.isFavorite === true}
          look="row"
        />
      )}
    </View>
  )
})

const s = StyleSheet.create({
  owner: {
    flex: 1,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusWords: {
    flexShrink: 1,
    ...Typography.small.bold,
    color: Colors.cardBody,
  },
})
