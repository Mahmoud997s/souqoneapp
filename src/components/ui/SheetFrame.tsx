import React from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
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
const CLOSE = 36
const DIM = FadeIn.duration(200)
const RISE = SlideInDown.duration(250).easing(Easing.bezier(0.22, 1, 0.36, 1))

interface SheetFrameProps {
  /** Starts the names of the sheet's own parts: its `-sheet`, `-backdrop` and `-close`. */
  testID: string
  isOpen: boolean
  title: string
  closeLabel: string
  onClose: () => void
}

/** A sheet that rises from the bottom of a page: the page dimmed behind it, a handle, a title and a way out. */
export function SheetFrame({ testID, isOpen, title, closeLabel, onClose, children }: React.PropsWithChildren<SheetFrameProps>) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.screen} testID={`${testID}-sheet`}>
        <Animated.View entering={DIM} style={[StyleSheet.absoluteFill, s.dim]}>
          <Pressable style={s.fill} onPress={onClose} accessible={false} testID={`${testID}-backdrop`} />
        </Animated.View>
        <Animated.View entering={RISE} style={[s.panel, { paddingBottom: Math.max(BOTTOM, insets.bottom) }]}>
          <View style={s.handle} />
          <View style={s.head}>
            <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {title}
            </Text>
            <Pressable
              style={s.close}
              onPress={onClose}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
              testID={`${testID}-close`}
            >
              <Ionicons name="close" size={16} color={Colors.cardTitle} />
            </Pressable>
          </View>
          {children}
        </Animated.View>
      </View>
      {isOpen ? <ModalToastHost /> : null}
    </Modal>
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
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 13,
  },
  title: {
    flexShrink: 1,
    ...Typography.heading.heavy,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  close: {
    width: CLOSE,
    height: CLOSE,
    borderRadius: CLOSE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardSoftSurface,
  },
})
