import React from 'react'
import { Share, StyleSheet, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { CARD_SHARE_LABEL } from '../../../utils/cardAccessibility'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { CardAvatar } from '../../ui/CardAvatar'
import { CardQuickChatButton } from '../../ui/CardQuickChatButton'
import { VerifiedBadge } from '../../ui/VerifiedBadge'
import { SELLER_ROW_HEIGHT } from '../largeCardLayout'
import type { ListingCardModel } from '../model/cardModel'
import { CardPlaceRow } from './CardPlaceRow'
import { CardText } from './CardText'
import { DRAWN_ONLY } from './drawnOnly'

interface CardSellerRowProps {
  item: UnifiedCardItem
  model: ListingCardModel
  place: string
  /** Off, the row keeps the place and the buttons. */
  showsSeller: boolean
  /** The viewer's own listing: nobody to chat with. */
  isOwn: boolean
}

function share(message: string): void {
  // Closing the share sheet rejects on some phones; there is nothing to tell the user.
  Share.share({ message }).catch(() => undefined)
}

/** Who sells it and where, then share and chat. */
export function CardSellerRow({ item, model, place, showsSeller, isOwn }: CardSellerRowProps) {
  const name = showsSeller ? item.sellerName?.trim() : undefined
  return (
    <View style={s.row} pointerEvents="box-none">
      <View style={s.seller} {...DRAWN_ONLY}>
        {name ? <CardAvatar name={name} uri={item.sellerAvatarUrl} size={36} testIDPrefix="card-seller" /> : null}
        <View style={s.words}>
          {name ? (
            <View style={s.nameLine}>
              <CardText testID="card-seller-name" style={s.name}>{name}</CardText>
              {item.isVerified && <VerifiedBadge size={14} />}
            </View>
          ) : null}
          {place ? <CardPlaceRow place={place} /> : null}
        </View>
      </View>
      <TouchableOpacity
        testID="card-share"
        accessibilityRole="button"
        accessibilityLabel={CARD_SHARE_LABEL}
        onPress={() => share(model.shareMessage)}
        activeOpacity={0.8}
        hitSlop={4}
        style={s.share}
      >
        <Ionicons name="share-social-outline" size={17} color={Colors.cardIconStrong} />
      </TouchableOpacity>
      {!isOwn && <CardQuickChatButton entityType={model.entityType} entityId={item.id} />}
    </View>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: SELLER_ROW_HEIGHT,
  },
  seller: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  words: {
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  name: {
    flexShrink: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 20,
    color: Colors.cardTitle,
  },
  share: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardSoftSurface,
  },
})
