import React, { useCallback, useRef, useState } from 'react'
import {
  GestureResponderEvent,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { useStartChat } from '../../hooks/useStartChat'
import { useRequireAuth } from '../../hooks/listing-detail/useRequireAuth'
import type { ContactEntityType } from '../../hooks/listing-detail/useListingContact'
import { detailRoute, hrefToPath } from '../../navigation/listingRoutes'
import { CardMintShine } from './CardMintShine'
import { useCardPressFeedback } from './cardPressFeedback'
import { CardSystem } from '../../constants/cardSystem'

export const CARD_QUICK_CHAT_LABEL = 'محادثة سريعة'

export interface CardQuickChatButtonProps {
  entityType: ContactEntityType
  entityId: string
}

/**
 * The card's "محادثة سريعة" button (stage 3 card look, "mint with shine"): a static
 * white-to-pale-mint fill, teal text and border, a white top highlight and a small teal
 * shadow. No blur, no animation.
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

  // The shadow sits on an outer view: iOS drops the shadow of a view that clips.
  return (
    <View style={s.shadow}>
      <TouchableOpacity
        testID="listing-card-quick-chat"
        accessibilityRole="button"
        accessibilityLabel={CARD_QUICK_CHAT_LABEL}
        accessibilityState={{ busy }}
        onPress={handlePress}
        {...pressFeedback}
        disabled={busy}
        activeOpacity={0.8}
        hitSlop={6}
        style={s.button}
      >
        <CardMintShine />
        <Ionicons name="chatbubble-ellipses-outline" size={14} color={Colors.primary} />
        <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.label} numberOfLines={1}>
          {CARD_QUICK_CHAT_LABEL}
        </Text>
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  shadow: {
    flexShrink: 0,
    borderRadius: 12,
    backgroundColor: Colors.white,
    ...Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.12,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primarySoft28,
    overflow: 'hidden',
  },
  label: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 10.5,
    lineHeight: 15,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
})

export const cardQuickChatButtonStyles = s
