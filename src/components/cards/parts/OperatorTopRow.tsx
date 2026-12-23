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
  isOnline: boolean
  /** Leaves the row's end to the heart. */
  hasHeart: boolean
  /** The end of the row. */
  children?: React.ReactNode
}

/** Who they are, whether they are online now, then their rating and place. */
export function OperatorTopRow({ model, isVerified, isOnline, hasHeart, children }: OperatorTopRowProps) {
  const { name, photo, rating, place } = model
  return (
    <View style={[operatorCardLayout.top, hasHeart && s.besideHeart]}>
      <View>
        <CardAvatar name={name} uri={photo} size={OPERATOR_AVATAR_SIZE} testIDPrefix="operator-avatar" />
        {isOnline && <View testID="operator-online" style={s.online} />}
      </View>
      <View style={s.who}>
        <View style={s.nameLine}>
          <CardText testID="operator-name" style={s.name}>{name}</CardText>
          {isVerified && (
            <View testID="operator-verified">
              <VerifiedBadge size={14} />
            </View>
          )}
        </View>
        <View style={s.under}>
          {rating && (
            <>
              <Ionicons name="star" size={11} color={Colors.warning} />
              <CardText testID="operator-rating" style={s.small}>{rating}</CardText>
              <CardText style={[s.small, s.dot]}>·</CardText>
            </>
          )}
          <Ionicons name="location-outline" size={12} color={Colors.cardSecondary} />
          <CardText testID="operator-place" style={[s.small, s.place]}>{place}</CardText>
        </View>
      </View>
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  besideHeart: {
    paddingEnd: 40,
  },
  online: {
    position: 'absolute',
    bottom: 0,
    end: 0,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.primaryStrong,
  },
  who: {
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  name: {
    flexShrink: 1,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14.5,
    lineHeight: 20,
    color: Colors.cardTitle,
  },
  under: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  small: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 18,
    color: Colors.cardSecondary,
  },
  dot: {
    color: Colors.separatorDot,
  },
  place: {
    flexShrink: 1,
  },
})
