import React, { memo, useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { Easing, FadeIn, SlideInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ModalToastHost } from '../../../components/ui/ModalToastHost'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { HOME } from '../homeTokens'
import { GpsRow } from './GpsRow'
import type { GpsState } from './gpsState'
import type { PickedWilaya } from './homeLocationStore'
import { HOME_LOCATION_TEXTS as T } from './homeLocationTexts'
import { LocationIntro } from './LocationIntro'
import type { HomeLocationSheetMode } from './useLocationSheet'
import { WilayaPicker } from './WilayaPicker'

const SHEET = HOME.placeSheet
const DIM = FadeIn.duration(SHEET.fadeMs)
const RISE = SlideInDown.duration(SHEET.slideMs).easing(Easing.bezier(0.22, 1, 0.36, 1))

export interface HomeLocationSheetProps {
  /** None while the sheet is closed. */
  mode: HomeLocationSheetMode
  gps: GpsState
  /** The place now: its governorate opens first. */
  governorateId: number | null
  /** The wilaya picked by hand. */
  wilayaId: number | null
  onClose: () => void
  onShowChooser: () => void
  onLocate: () => void
  onOpenSettings: () => void
  onPickWilaya: (wilaya: PickedWilaya) => void
}

/** The sheet behind the home's place button: a word about location on the first open, and the ways to set the place. */
export const HomeLocationSheet = memo(function HomeLocationSheet({
  mode,
  gps,
  governorateId,
  wilayaId,
  onClose,
  onShowChooser,
  onLocate,
  onOpenSettings,
  onPickWilaya,
}: HomeLocationSheetProps) {
  const insets = useSafeAreaInsets()
  // What was open stays drawn while the sheet fades away.
  const [drawn, setDrawn] = useState(mode)
  if (mode && mode !== drawn) setDrawn(mode)

  return (
    <Modal visible={mode !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.screen} testID="home-location-sheet">
        <Animated.View entering={DIM} style={[StyleSheet.absoluteFill, s.dim]}>
          <Pressable style={s.fill} onPress={onClose} accessible={false} testID="home-location-backdrop" />
        </Animated.View>
        <Animated.View entering={RISE} style={[s.panel, { paddingBottom: Math.max(SHEET.bottom, insets.bottom) }]}>
          <View style={s.handle} />
          <View style={s.head}>
            <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {drawn === 'intro' ? T.introTitle : T.title}
            </Text>
            <Pressable
              style={s.close}
              onPress={onClose}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={T.close}
              testID="home-location-close"
            >
              <Ionicons name="close" size={SHEET.closeIcon} color={Colors.cardTitle} />
            </Pressable>
          </View>
          {drawn === 'intro' ? (
            <LocationIntro onLocate={onLocate} onPick={onShowChooser} onLater={onClose} />
          ) : (
            <View style={s.chooser} testID="home-location-chooser">
              <GpsRow state={gps} onLocate={onLocate} onOpenSettings={onOpenSettings} />
              <OrLine />
              <WilayaPicker governorateId={governorateId} wilayaId={wilayaId} onPick={onPickWilaya} />
            </View>
          )}
        </Animated.View>
      </View>
      {mode ? <ModalToastHost /> : null}
    </Modal>
  )
})

function OrLine() {
  return (
    <View style={s.or}>
      <View style={s.orLine} />
      <Text style={s.orText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {T.orPick}
      </Text>
      <View style={s.orLine} />
    </View>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  dim: { backgroundColor: Colors.scrimDark40 },
  fill: { flex: 1 },
  panel: {
    maxHeight: '80%',
    padding: SHEET.padding,
    borderTopLeftRadius: SHEET.radius,
    borderTopRightRadius: SHEET.radius,
    backgroundColor: Colors.surface,
  },
  handle: {
    alignSelf: 'center',
    width: SHEET.handle.width,
    height: SHEET.handle.height,
    borderRadius: SHEET.handle.height / 2,
    marginBottom: SHEET.handle.after,
    backgroundColor: Colors.cardMutedEdge,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SHEET.row.gap,
    marginBottom: SHEET.titleAfter,
  },
  title: {
    flexShrink: 1,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: SHEET.title,
    lineHeight: SHEET.titleLine,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  close: {
    width: SHEET.close,
    height: SHEET.close,
    borderRadius: SHEET.close / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardSoftSurface,
  },
  // Lets the wilayas scroll inside the sheet instead of growing past the screen.
  chooser: { flexShrink: 1 },
  or: { flexDirection: 'row', alignItems: 'center', gap: SHEET.or.gap, marginVertical: SHEET.or.around },
  orLine: { flex: 1, height: 1, backgroundColor: Colors.homeEdge },
  orText: { fontFamily: 'Almarai_700Bold', fontSize: SHEET.or.text, lineHeight: SHEET.or.textLine, color: Colors.cardSecondary },
})
