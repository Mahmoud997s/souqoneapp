import React from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { useListingContact } from '../../../hooks/listing-detail/useListingContact'
import { CardMintShine } from '../../ui/CardMintShine'
import { useCardPressFeedback } from '../../ui/cardPressFeedback'
import { operatorCardLayout } from '../operatorCardLayout'
import { CardText } from './CardText'

interface OperatorContactRowProps {
  id: string
  name: string
  hasWhatsApp: boolean
}

/** Drawn 34 high, pressed 44 high. */
const HIT_SLOP = { top: 5, bottom: 5 }

/** Call, and WhatsApp or, without it, chat. The number is asked for on the tap, never while the list is drawn. */
export function OperatorContactRow({ id, name, hasWhatsApp }: OperatorContactRowProps) {
  const contact = useListingContact('OPERATOR_LISTING', id, `/equipment/operators/${id}`, name, { toastErrors: true })
  const pressFeedback = useCardPressFeedback()
  const button = { accessibilityRole: 'button', activeOpacity: 0.8, hitSlop: HIT_SLOP, ...pressFeedback } as const
  return (
    <View style={operatorCardLayout.contact} pointerEvents="box-none">
      <TouchableOpacity
        {...button}
        testID="operator-call"
        accessibilityLabel="اتصال بالمشغل"
        onPress={contact.call}
        style={[operatorCardLayout.contactButton, s.button, s.call]}
      >
        <Ionicons name="call" size={14} color={Colors.white} />
        <CardText style={[s.words, s.callWords]}>اتصال</CardText>
      </TouchableOpacity>
      <TouchableOpacity
        {...button}
        testID={hasWhatsApp ? 'operator-whatsapp' : 'operator-chat'}
        accessibilityLabel={hasWhatsApp ? 'تواصل عبر واتساب' : 'محادثة المشغل'}
        onPress={hasWhatsApp ? contact.whatsApp : contact.chat}
        style={[operatorCardLayout.contactButton, s.button, s.soft]}
      >
        <CardMintShine />
        <Ionicons
          name={hasWhatsApp ? 'logo-whatsapp' : 'chatbubble-ellipses-outline'}
          size={14}
          color={Colors.primaryStrong}
        />
        <CardText style={s.words}>{hasWhatsApp ? 'واتساب' : 'محادثة'}</CardText>
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  call: {
    backgroundColor: Colors.primaryStrong,
  },
  soft: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardTeal28,
  },
  words: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11.5,
    lineHeight: 17,
    color: Colors.primaryStrong,
  },
  callWords: {
    color: Colors.white,
  },
})
