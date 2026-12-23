import React, { useCallback, useRef, useState } from 'react'
import {
  GestureResponderEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { useStartChat } from '../../hooks/useStartChat'
import { useRequireAuth } from '../../hooks/listing-detail/useRequireAuth'
import type { ContactEntityType } from '../../types/contact.types'
import { detailRoute, hrefToPath } from '../../navigation/listingRoutes'
import { useCardPressFeedback } from './cardPressFeedback'
import { CardSystem } from '../../constants/cardSystem'

export const CARD_QUICK_CHAT_LABEL = 'محادثة'

export interface CardQuickChatButtonProps {
  entityType: ContactEntityType
  entityId: string
}

/**
 * The card's "محادثة" button: teal words on pale mint.
 *
 * Opens the chat through useStartChat. A guest goes to sign-in first and comes back to the
 * listing's page. The card hides the button for the listing's owner.
 */
export function CardQuickChatButton({ entityType, entityId }: CardQuickChatButtonProps) {
  const { requireAuth } = useRequireAuth()
  const { startChat } = useStartChat(entityType, entityId, { toastErrors: true })
  const [busy, setBusy] = useState(false)
  const pressFeedback = useCardPressFeedback()
  const busyRef = useRef(false)

  const handlePress = useCallback(
    (e?: GestureResponderEvent) => {
      e?.stopPropagation?.()
      if (busyRef.current) return
      requireAuth(hrefToPath(detailRoute(entityType, entityId)), () => {
        busyRef.current = true
        setBusy(true)
        void startChat().finally(() => {
          busyRef.current = false
          setBusy(false)
        })
      })
    },
    [entityId, entityType, requireAuth, startChat]
  )

  return (
    <TouchableOpacity
      testID="listing-card-quick-chat"
      accessibilityRole="button"
      accessibilityLabel={CARD_QUICK_CHAT_LABEL}
      accessibilityState={{ busy }}
      onPress={handlePress}
      {...pressFeedback}
      disabled={busy}
      activeOpacity={0.8}
      hitSlop={4}
      style={s.button}
    >
      <Ionicons name="chatbubble-ellipses-outline" size={16} color={Colors.primaryStrong} />
      <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.label} numberOfLines={1}>
        {CARD_QUICK_CHAT_LABEL}
      </Text>
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  button: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: Colors.cardMintSurface,
  },
  label: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 12.5,
    lineHeight: 20,
    color: Colors.primaryStrong,
    writingDirection: 'rtl',
  },
})

/** Read by the card height tests. @internal */
export const cardQuickChatButtonStyles = s
