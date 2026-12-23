import React from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { Colors, BrandColors } from '../../constants/colors'
import type { ContactActionType } from '../../types/contact.types'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { Shadows } from '../../constants/shadows'
import { lineHeightFor } from '../../constants/typography'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { GlassSurface } from '../navigation/GlassSurface'
import type { GlassSupport } from '../navigation/glassCapability'

export const CONTACT_ACTIONS_BAR_HEIGHT = 64.4
export const CONTACT_ACTIONS_HIDDEN_TRANSLATE_Y = 100


export type ContactAvailability =
  | { mode: 'full' }
  | { mode: 'noWhatsapp' }
  | { mode: 'chatOnly' }
  | { mode: 'hidden' }

export interface ContactActionsProps {
  variant: 'inline' | 'sticky'
  availability: ContactAvailability
  busyAction: ContactActionType | null
  onCall: () => void
  onWhatsApp: () => void
  onChat: () => void
  scrollY?: SharedValue<number>
  threshold?: number
  support?: GlassSupport
}

/**
 * ContactActions
 * Presentational contact action buttons.
 * Supports inline card layout and sticky glassmorphic floating bar layout.
 * Supports four availability modes: full, noWhatsapp, chatOnly, and hidden.
 * When variant='sticky' and scrollY is passed, smoothly fades & slides in
 * only after the user scrolls past the main inline contact card (threshold).
 */
export function ContactActions({
  variant,
  availability,
  busyAction,
  onCall,
  onWhatsApp,
  onChat,
  scrollY,
  threshold = 300,
  support,
}: ContactActionsProps) {
  const insets = useSafeAreaInsets()

  const anyBusy = busyAction != null
  const isChatBusy = busyAction === 'chat'
  const isWhatsappBusy = busyAction === 'whatsapp'
  const isCallBusy = busyAction === 'call'
  const isSticky = variant === 'sticky'
  const buttonSizeStyle = isSticky ? null : s.inlineButton

  const animatedStickyStyle = useAnimatedStyle(() => {
    if (!scrollY) {
      return { transform: [{ translateY: 0 }] }
    }
    const translateY = interpolate(
      scrollY.value,
      [threshold - 50, threshold],
      [CONTACT_ACTIONS_HIDDEN_TRANSLATE_Y, 0],
      Extrapolation.CLAMP
    )
    return {
      transform: [{ translateY }],
      pointerEvents: scrollY.value >= threshold - 30 ? 'auto' : 'none',
    }
  })

  // Every hook above runs on every render; the early return stays below them.
  if (availability.mode === 'hidden') {
    return null
  }

  const content = (
    <View style={s.buttonsRow}>
      {/* Chat Action (available in all non-hidden modes) */}
      <TouchableOpacity
        style={[
          s.button,
          buttonSizeStyle,
          s.chatButton,
          availability.mode === 'chatOnly' && s.fullWidthButton,
        ]}
        onPress={onChat}
        disabled={anyBusy}
        accessibilityState={{ disabled: anyBusy, busy: isChatBusy }}
        activeOpacity={0.8}
        testID="btn-contact-chat"
      >
        {isChatBusy ? (
          <ActivityIndicator
            testID="btn-contact-chat-spinner"
            size="small"
            color={Colors.primary}
          />
        ) : (
          <>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={17}
              color={Colors.primary}
            />
            <Text style={s.chatButtonText}>محادثة</Text>
          </>
        )}
      </TouchableOpacity>

      {/* WhatsApp Action (only in full mode) */}
      {availability.mode === 'full' ? (
        <TouchableOpacity
          style={[s.button, buttonSizeStyle, s.whatsappButton]}
          onPress={onWhatsApp}
          disabled={anyBusy}
          accessibilityState={{ disabled: anyBusy, busy: isWhatsappBusy }}
          activeOpacity={0.8}
          testID="btn-contact-whatsapp"
        >
          {isWhatsappBusy ? (
            <ActivityIndicator
              testID="btn-contact-whatsapp-spinner"
              size="small"
              color={Colors.white}
            />
          ) : (
            <>
              <Ionicons name="logo-whatsapp" size={17} color={Colors.white} />
              <Text style={s.whatsappButtonText}>واتساب</Text>
            </>
          )}
        </TouchableOpacity>
      ) : null}

      {/* Call Action (in full & noWhatsapp modes) */}
      {availability.mode === 'full' || availability.mode === 'noWhatsapp' ? (
        <TouchableOpacity
          style={[s.button, buttonSizeStyle, s.callButton]}
          onPress={onCall}
          disabled={anyBusy}
          accessibilityState={{ disabled: anyBusy, busy: isCallBusy }}
          activeOpacity={0.8}
          testID="btn-contact-call"
        >
          {isCallBusy ? (
            <ActivityIndicator
              testID="btn-contact-call-spinner"
              size="small"
              color={Colors.white}
            />
          ) : (
            <>
              <Ionicons name="call-outline" size={17} color={Colors.white} />
              <Text style={s.callButtonText}>اتصال</Text>
            </>
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  )

  if (isSticky) {
    return (
      <Animated.View
        style={[
          s.stickyWrapper,
          { bottom: Math.max(insets.bottom, 12) },
          animatedStickyStyle,
        ]}
        pointerEvents="box-none"
      >
        <View style={s.stickyCard}>
          <GlassSurface
            testID="contact-actions"
            variant="surface"
            borderRadius={Radius.xl}
            noBorder
            intensity={70}
            washColor={BottomBarTokens.stickyCardWashBg}
            support={support}
          />
          {content}
        </View>
      </Animated.View>
    )
  }

  return <View style={s.inlineContainer}>{content}</View>
}

const s = StyleSheet.create({
  inlineContainer: {
    marginHorizontal: Spacing.space4,
    marginVertical: Spacing.space2,
  },
  stickyWrapper: {
    position: 'absolute',
    left: Spacing.space4,
    right: Spacing.space4,
    zIndex: 90,
  },
  stickyCard: {
    backgroundColor: 'transparent',
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2 + 2,
    borderRadius: Radius.xl,
    borderWidth: 1.2,
    borderColor: Colors.whiteAlpha75,
    overflow: 'hidden',
    ...Shadows.floating,
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
  },
  button: {
    flex: 1,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    gap: 6,
  },
  inlineButton: {
    height: Spacing.touch,
  },
  fullWidthButton: {
    flex: 1,
  },
  callButton: {
    backgroundColor: Colors.primaryStrong,
  },
  callButtonText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.white,
  },
  whatsappButton: {
    backgroundColor: BrandColors.whatsapp,
  },
  whatsappButtonText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.white,
  },
  chatButton: {
    backgroundColor: Colors.whiteAlpha82,
    borderWidth: 1,
    borderColor: Colors.scrimDark08,
  },
  chatButtonText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.primary,
  },
})
