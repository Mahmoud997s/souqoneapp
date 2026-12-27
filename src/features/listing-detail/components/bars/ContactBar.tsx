import React from 'react'
import type { ContactActionType } from '../../../../types/contact.types'
import { BarButton, BottomBar } from './BottomBar'

export interface ContactBarProps {
  isGuest: boolean
  hasWhatsapp: boolean
  busyAction: ContactActionType | null
  onChat: () => void
  onWhatsApp: () => void
  onCall: () => void
}

/** How to reach the seller. A guest is asked to sign in on the way. */
export function ContactBar({ isGuest, hasWhatsapp, busyAction, onChat, onWhatsApp, onCall }: ContactBarProps) {
  const isDisabled = Boolean(busyAction)
  return (
    <BottomBar testID="detail-contact-bar">
      <BarButton
        testID="btn-contact-chat"
        label={isGuest ? 'محادثة' : 'محادثة فورية'}
        icon="chatbubble-ellipses-outline"
        isBusy={busyAction === 'chat'}
        isDisabled={isDisabled}
        onPress={onChat}
      />
      {hasWhatsapp ? (
        <BarButton
          testID="btn-contact-whatsapp"
          label="واتساب"
          icon="logo-whatsapp"
          look="mint"
          isBusy={busyAction === 'whatsapp'}
          isDisabled={isDisabled}
          onPress={onWhatsApp}
        />
      ) : null}
      <BarButton
        testID="btn-contact-call"
        label="اتصال"
        spoken={isGuest ? 'سجّل الدخول للاتصال' : undefined}
        icon="call-outline"
        look="soft"
        isIconOnly={!isGuest}
        isBusy={busyAction === 'call'}
        isDisabled={isDisabled}
        onPress={onCall}
      />
    </BottomBar>
  )
}
