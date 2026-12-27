import React from 'react'
import { StyleSheet, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { CARD_CHAT_LABEL } from '../../../utils/cardAccessibility'
import { useListingContact } from '../../../hooks/useListingContact'
import { operatorCardLayout } from '../operatorCardLayout'
import { CardText } from './CardText'

interface OperatorContactButtonsProps {
  id: string
  name: string
}

/** Drawn 32 high, pressed 44 high. */
const HIT_SLOP = { top: 6, bottom: 6 }

/** Call and chat. The number is asked for on the tap, never while the list is drawn. */
export function OperatorContactButtons({ id, name }: OperatorContactButtonsProps) {
  const contact = useListingContact('OPERATOR_LISTING', id, `/equipment/operators/${id}`, name)
  const button = { accessibilityRole: 'button', activeOpacity: 0.8, hitSlop: HIT_SLOP } as const
  return (
    <>
      <TouchableOpacity
        {...button}
        testID="operator-call"
        accessibilityLabel="اتصال بالمشغل"
        onPress={contact.call}
        style={[operatorCardLayout.contactButton, s.button, s.call]}
      >
        <Ionicons name="call" size={13} color={Colors.white} />
        <CardText style={[s.words, s.callWords]}>اتصال</CardText>
      </TouchableOpacity>
      <TouchableOpacity
        {...button}
        testID="operator-chat"
        accessibilityLabel="راسل المشغل"
        onPress={contact.chat}
        style={[operatorCardLayout.contactButton, s.button, s.chat]}
      >
        <Ionicons name="chatbubble-ellipses-outline" size={13} color={Colors.primaryStrong} />
        <CardText style={s.words}>{CARD_CHAT_LABEL}</CardText>
      </TouchableOpacity>
    </>
  )
}

const s = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  call: {
    backgroundColor: Colors.primaryStrong,
  },
  chat: {
    backgroundColor: Colors.cardMintSurface,
  },
  words: {
    ...Typography.small.heavy,
    color: Colors.primaryStrong,
  },
  callWords: {
    color: Colors.white,
  },
})
