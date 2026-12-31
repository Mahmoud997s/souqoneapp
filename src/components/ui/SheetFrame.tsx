import React, { useEffect } from 'react'
import { BackHandler, KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { Easing, FadeIn, SlideInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'
import { ModalToastHost } from './ModalToastHost'

/** From the sheet's edge to what stands in it. */
export const SHEET_PADDING = 20
const RADIUS = 24
/** Under the last thing in it, on a phone with no home bar. */
const BOTTOM = 32
const HANDLE = { width: 40, height: 4 }
const BUTTON = 36
const DIM = FadeIn.duration(200)
const RISE = SlideInDown.duration(250).easing(Easing.bezier(0.22, 1, 0.36, 1))

interface SheetFrameProps {
  /** Starts the names of the sheet's own parts: its `-sheet`, `-backdrop` and `-close`. */
  testID: string
  isOpen: boolean
  title: string
  closeLabel: string
  onClose: () => void
  /** Leads to the part of the sheet this one was opened from. */
  back?: { label: string; onPress: () => void }
  /** Stays under what scrolls. */
  footer?: React.ReactNode
  /** For long lists: it may take a little more of the screen. */
  isTall?: boolean
  /** For a sheet that is typed in: it stands above the keyboard. */
  hasField?: boolean
  /**
   * Drawn over the page itself instead of in a window of its own, so that an app window, such as the terms,
   * can open over it. It has to stand last in a page that fills the screen.
   */
  isInPage?: boolean
  /** iOS: once the sheet's window has gone, when another system window may open. */
  onDismissed?: () => void
}

/** A sheet that rises from the bottom of a page: the page dimmed behind it, a handle, a title and a way out. */
export function SheetFrame({
  testID,
  isOpen,
  title,
  closeLabel,
  onClose,
  back,
  footer,
  isTall = false,
  hasField = false,
  isInPage = false,
  onDismissed,
  children,
}: React.PropsWithChildren<SheetFrameProps>) {
  const insets = useSafeAreaInsets()
  const dismiss = back?.onPress ?? onClose

  useEffect(() => {
    if (!isInPage || !isOpen) return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss()
      return true
    })
    return () => listener.remove()
  }, [isInPage, isOpen, dismiss])

  const sheet = (
    <KeyboardAvoidingView style={[s.screen, isInPage && StyleSheet.absoluteFill]} behavior="padding" enabled={hasField} accessibilityViewIsModal={isInPage} testID={`${testID}-sheet`}>
      <Animated.View entering={DIM} style={[StyleSheet.absoluteFill, s.dim]}>
        <Pressable style={s.fill} onPress={onClose} accessible={false} testID={`${testID}-backdrop`} />
      </Animated.View>
      <Animated.View entering={RISE} style={[s.panel, isTall && s.tall, { paddingBottom: Math.max(BOTTOM, insets.bottom) }]}>
        <View style={s.handle} />
        <View style={s.head}>
          {back && <RoundButton icon="chevron-forward" label={back.label} onPress={back.onPress} testID={`${testID}-back`} />}
          <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {title}
          </Text>
          <RoundButton icon="close" label={closeLabel} onPress={onClose} testID={`${testID}-close`} />
        </View>
        {children}
        {footer && <View style={s.footer}>{footer}</View>}
      </Animated.View>
    </KeyboardAvoidingView>
  )

  if (isInPage) return isOpen ? sheet : null

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={dismiss} onDismiss={onDismissed} statusBarTranslucent testID={`${testID}-window`}>
      {sheet}
      {isOpen ? <ModalToastHost /> : null}
    </Modal>
  )
}

interface RoundButtonProps {
  icon: React.ComponentProps<typeof Ionicons>['name']
  label: string
  onPress: () => void
  testID: string
}

function RoundButton({ icon, label, onPress, testID }: RoundButtonProps) {
  return (
    <Pressable style={s.round} onPress={onPress} hitSlop={4} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
      <Ionicons name={icon} size={16} color={Colors.cardTitle} />
    </Pressable>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  dim: { backgroundColor: Colors.scrimDark40 },
  fill: { flex: 1 },
  panel: {
    maxHeight: '80%',
    padding: SHEET_PADDING,
    borderTopLeftRadius: RADIUS,
    borderTopRightRadius: RADIUS,
    backgroundColor: Colors.page,
  },
  tall: { maxHeight: '86%' },
  handle: {
    alignSelf: 'center',
    ...HANDLE,
    borderRadius: HANDLE.height / 2,
    marginBottom: 16,
    backgroundColor: Colors.cardMutedEdge,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 13,
  },
  title: {
    flex: 1,
    ...Typography.heading.heavy,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  round: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  footer: {
    marginHorizontal: -SHEET_PADDING,
    paddingTop: 12,
    paddingHorizontal: SHEET_PADDING,
    borderTopWidth: 1,
    borderTopColor: Colors.cardDivider,
  },
})
