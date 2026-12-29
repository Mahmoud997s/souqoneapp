import React, { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { CardSystem } from '../../../constants/cardSystem'
import { AUTH_COPY } from '../../../constants/authMessages'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

/** The server takes one request a minute. */
const WAIT_SECONDS = 60

const twoDigits = (value: number) => String(value).padStart(2, '0')

/**
 * The wait before another code can be asked for, then the way to ask. It counts on its own, so the page around it is not
 * drawn again each second.
 */
export function ResendTimer({ onResend }: { onResend: () => Promise<boolean> }) {
  const [left, setLeft] = useState(WAIT_SECONDS)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (left <= 0) return
    const tick = setTimeout(() => setLeft((value) => value - 1), 1000)
    return () => clearTimeout(tick)
  }, [left])

  const resend = async () => {
    if (sending) return
    setSending(true)
    const asked = await onResend()
    setSending(false)
    if (asked) setLeft(WAIT_SECONDS)
  }

  return (
    <View style={s.area}>
      {left > 0 ? (
        <Text testID="verify-resend-timer" style={s.wait} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {AUTH_COPY.verify.resendWaitPrefix} {`${twoDigits(Math.floor(left / 60))}:${twoDigits(left % 60)}`}
        </Text>
      ) : (
        <TouchableOpacity
          testID="verify-resend-btn"
          style={s.touch}
          onPress={resend}
          disabled={sending}
          accessibilityRole="button"
          accessibilityLabel={AUTH_COPY.verify.resendAction}
        >
          {sending ? (
            <ActivityIndicator size="small" color={Colors.primaryStrong} />
          ) : (
            <Text style={s.ask} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {AUTH_COPY.verify.resendAction}
            </Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  area: { minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  touch: { minHeight: Spacing.touch, justifyContent: 'center', paddingHorizontal: Spacing.space3 },
  wait: { ...Typography.small.regular, color: Colors.cardSecondary, writingDirection: 'rtl' },
  ask: { ...Typography.small.heavy, color: Colors.primaryStrong, writingDirection: 'rtl' },
})
