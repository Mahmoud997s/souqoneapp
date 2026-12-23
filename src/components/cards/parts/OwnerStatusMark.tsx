import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { createShadow } from '../../../constants/shadows'
import type { OwnerCardStatus } from '../../../utils/listing-status/ownerCardState'
import type { OwnerCardSize } from '../cardSize'
import { CardText } from './CardText'

const DOT_COLORS: Record<OwnerCardStatus['tone'], string> = {
  live: Colors.primary,
  warning: Colors.amberText,
  neutral: Colors.cardStatusDot,
}

export function OwnerStatusDot({ tone }: Pick<OwnerCardStatus, 'tone'>) {
  return <View testID={`owner-status-dot-${tone}`} style={[s.dot, { backgroundColor: DOT_COLORS[tone] }]} />
}

/** Where the listing stands, on its photo in the heart's place. */
export function OwnerStatusMark({ status, size }: { status: OwnerCardStatus; size: OwnerCardSize }) {
  return (
    <View testID="owner-status" style={[s.mark, size === 'large' ? s.markOnLarge : s.markOnRow]}>
      <OwnerStatusDot tone={status.tone} />
      <CardText style={[s.label, size === 'large' ? s.labelOnLarge : s.labelOnRow]}>{status.label}</CardText>
    </View>
  )
}

const s = StyleSheet.create({
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  mark: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: Colors.white,
    ...createShadow({ color: Colors.slateHeading, offsetY: 1, opacity: 0.12, radius: 1, elevation: 1 }),
  },
  markOnLarge: {
    top: 12,
    end: 12,
    paddingHorizontal: 9,
  },
  markOnRow: {
    top: 10,
    end: 10,
    paddingHorizontal: 8,
  },
  label: {
    color: Colors.cardBody,
  },
  labelOnLarge: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11,
    lineHeight: 17,
  },
  labelOnRow: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 10,
    lineHeight: 15,
  },
})
