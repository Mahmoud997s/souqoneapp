import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { CardAvatar } from '../../ui/CardAvatar'
import { VerifiedBadge } from '../../ui/VerifiedBadge'
import type { OperatorCardModel } from '../model/operatorCardModel'
import { OPERATOR_AVATAR_SIZE, operatorCardLayout } from '../operatorCardLayout'
import { CardText } from './CardText'

interface OperatorTopRowProps {
  model: OperatorCardModel
  isVerified: boolean
  /** Leaves the row's end to the heart. */
  hasHeart: boolean
}

/** Who they are, their rating and place, then the wage. */
export function OperatorTopRow({ model, isVerified, hasHeart }: OperatorTopRowProps) {
  const { name, photo, rating, place, price, priceLabel } = model
  return (
    <View style={[operatorCardLayout.top, hasHeart && s.besideHeart]}>
      <View>
        <CardAvatar name={name} uri={photo} size={OPERATOR_AVATAR_SIZE} testIDPrefix="operator-avatar" />
        {isVerified && (
          <View testID="operator-verified" style={s.verified}>
            <VerifiedBadge size={14} />
          </View>
        )}
      </View>
      <View style={s.who}>
        <CardText testID="operator-name" style={s.name}>{name}</CardText>
        <View style={s.under}>
          {rating && (
            <>
              <Ionicons name="star" size={11} color={Colors.warning} />
              <CardText testID="operator-rating" style={s.small}>{rating}</CardText>
              <CardText style={[s.small, s.dot]}>·</CardText>
            </>
          )}
          <Ionicons name="location-outline" size={11} color={Colors.cardSecondary} />
          <CardText testID="operator-place" style={[s.small, s.place]}>{place}</CardText>
        </View>
      </View>
      {price ? (
        <CardText testID="operator-price" style={s.price}>
          {price.amount}
          <CardText style={s.period}>{` / ${price.period}`}</CardText>
        </CardText>
      ) : (
        <CardText testID="operator-price" style={s.askForPrice}>{priceLabel}</CardText>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  besideHeart: {
    paddingEnd: 34,
  },
  verified: {
    position: 'absolute',
    bottom: -2,
    end: -2,
  },
  who: {
    flex: 1,
  },
  name: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.cardTitle,
  },
  under: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  small: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10.5,
    lineHeight: 15,
    color: Colors.cardSecondary,
  },
  dot: {
    color: Colors.separatorDot,
  },
  place: {
    flexShrink: 1,
  },
  price: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.primaryStrong,
  },
  period: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10.5,
    color: Colors.cardSecondary,
  },
  askForPrice: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 20,
    color: Colors.cardSecondary,
  },
})
