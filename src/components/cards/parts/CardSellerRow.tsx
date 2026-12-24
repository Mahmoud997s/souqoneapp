import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { CardAvatar } from '../../ui/CardAvatar'
import { CardQuickChatButton } from '../../ui/CardQuickChatButton'
import { VerifiedBadge } from '../../ui/VerifiedBadge'
import { LAST_ROW_HEIGHT, SELLER_PHOTO_SIZE } from '../largeCardLayout'
import type { ListingCardModel } from '../model/cardModel'
import { CardPlaceRow } from './CardPlaceRow'
import { CardText } from './CardText'
import { DRAWN_ONLY } from './drawnOnly'

interface CardSellerRowProps {
  item: UnifiedCardItem
  model: ListingCardModel
  place: string
  /** Off, the row keeps the place and the chat button. */
  showsSeller: boolean
  /** The viewer's own listing: nobody to chat with. */
  isOwn: boolean
}

/** Who sells it and where, then chat. */
export function CardSellerRow({ item, model, place, showsSeller, isOwn }: CardSellerRowProps) {
  const name = showsSeller ? item.sellerName?.trim() : undefined
  return (
    <View style={s.row} pointerEvents="box-none">
      <View style={s.seller} {...DRAWN_ONLY}>
        {name ? <CardAvatar name={name} uri={item.sellerAvatarUrl} size={SELLER_PHOTO_SIZE} testIDPrefix="card-seller" /> : null}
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
      {!isOwn && <CardQuickChatButton entityType={model.entityType} entityId={item.id} />}
    </View>
  )
}

const s = StyleSheet.create({
  row: {
    // Its own, and not only the row's round it: it is what keeps a place with no name over it in the middle.
    minHeight: LAST_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seller: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    ...Typography.label.bold,
    color: Colors.cardTitle,
  },
})
