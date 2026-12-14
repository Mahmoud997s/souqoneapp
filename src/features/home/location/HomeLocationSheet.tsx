import React, { memo, useCallback, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { Colors } from '../../../constants/colors'
import { CardSystem } from '../../../constants/cardSystem'
import { locationsApi } from '../../../api/locations'
import type { GovernorateRef, WilayaRef } from '../../../types/location.types'
import { ModalToastHost } from '../../../components/ui/ModalToastHost'
import { HOME_LOCATION_TEXTS as T } from './homeLocationTexts'
import type { HomeLocationPermission, HomeLocationSheetMode, HomeLocationState } from './useHomeLocation'

/** The app's governorate and wilaya lists, read once per app run (the API layer keeps them too). */
export const homeLocationKeys = {
  governorates: ['locations', 'governorates'] as const,
  wilayas: (governorateId: number) => ['locations', 'wilayas', governorateId] as const,
}

const FONT_SCALE = CardSystem.maxFontScale

export interface HomeLocationSheetProps {
  mode: HomeLocationSheetMode
  permission: HomeLocationPermission
  usingGps: boolean
  selectedWilayaId: number | null
  onClose: () => void
  onShowChooser: () => void
  onLocateMe: () => void
  onPickWilaya: HomeLocationState['pickWilaya']
}

/**
 * The home's place sheet, as the approved prototype draws it ("locSheet"):
 * the first-open explainer, and the chooser behind the header pill ("use my
 * current location", or a governorate and one of its wilayas). The lists are
 * the app's own governorates and wilayas.
 */
export const HomeLocationSheet = memo(function HomeLocationSheet({
  mode,
  permission,
  usingGps,
  selectedWilayaId,
  onClose,
  onShowChooser,
  onLocateMe,
  onPickWilaya,
}: HomeLocationSheetProps) {
  const insets = useSafeAreaInsets()
  const visible = mode !== null
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.overlay} testID="home-location-sheet">
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={T.close} testID="home-location-backdrop" />
        <View style={[s.panel, { paddingBottom: 16 + insets.bottom }]}>
          {mode === 'intro' ? (
            <Intro onLocateMe={onLocateMe} onPick={onShowChooser} onLater={onClose} />
          ) : (
            <Chooser
              visible={visible}
              permission={permission}
              usingGps={usingGps}
              selectedWilayaId={selectedWilayaId}
              onClose={onClose}
              onLocateMe={onLocateMe}
              onPickWilaya={onPickWilaya}
            />
          )}
        </View>
      </View>
      {visible ? <ModalToastHost /> : null}
    </Modal>
  )
})

function Intro({ onLocateMe, onPick, onLater }: { onLocateMe: () => void; onPick: () => void; onLater: () => void }) {
  return (
    <View testID="home-location-intro">
      <View style={s.introIcon}>
        <Ionicons name="location-outline" size={24} color={Colors.primary} />
      </View>
      <Text style={s.introTitle} maxFontSizeMultiplier={FONT_SCALE}>
        {T.introTitle}
      </Text>
      <Text style={s.introBody} maxFontSizeMultiplier={FONT_SCALE}>
        {T.introBody}
      </Text>
      <Pressable style={s.primaryBtn} onPress={onLocateMe} accessibilityRole="button" testID="home-location-use">
        <Ionicons name="locate" size={16} color={Colors.white} />
        <Text style={s.primaryBtnText} maxFontSizeMultiplier={FONT_SCALE}>
          {T.useMyLocation}
        </Text>
      </Pressable>
      <Pressable style={s.outlineBtn} onPress={onPick} accessibilityRole="button" testID="home-location-pick">
        <Text style={s.outlineBtnText} maxFontSizeMultiplier={FONT_SCALE}>
          {T.pickMyself}
        </Text>
      </Pressable>
      <Pressable style={s.laterBtn} onPress={onLater} accessibilityRole="button" testID="home-location-later">
        <Text style={s.laterText} maxFontSizeMultiplier={FONT_SCALE}>
          {T.later}
        </Text>
      </Pressable>
    </View>
  )
}

function Chooser({
  visible,
  permission,
  usingGps,
  selectedWilayaId,
  onClose,
  onLocateMe,
  onPickWilaya,
}: {
  visible: boolean
  permission: HomeLocationPermission
  usingGps: boolean
  selectedWilayaId: number | null
  onClose: () => void
  onLocateMe: () => void
  onPickWilaya: HomeLocationState['pickWilaya']
}) {
  const governorates = useQuery({
    queryKey: homeLocationKeys.governorates,
    queryFn: locationsApi.getGovernorates,
    enabled: visible,
    staleTime: Infinity,
  })
  const [openGov, setOpenGov] = useState<number | null>(null)
  const toggle = useCallback((id: number) => setOpenGov((cur) => (cur === id ? null : id)), [])
  const note = permission === 'denied' ? T.permissionOff : usingGps ? T.inUse : ''

  return (
    <View style={s.chooser} testID="home-location-chooser">
      <View style={s.chooserHead}>
        <Text style={s.chooserTitle} maxFontSizeMultiplier={FONT_SCALE}>
          {T.chooserTitle}
        </Text>
        <Pressable style={s.closeBtn} onPress={onClose} accessibilityRole="button" accessibilityLabel={T.close} testID="home-location-close" hitSlop={8}>
          <Ionicons name="close" size={16} color={Colors.text} />
        </Pressable>
      </View>
      <Text style={s.chooserBody} maxFontSizeMultiplier={FONT_SCALE}>
        {T.chooserBody}
      </Text>
      <Pressable style={s.currentBtn} onPress={onLocateMe} accessibilityRole="button" testID="home-location-use-current">
        <Ionicons name="locate" size={16} color={Colors.primary} />
        <Text style={s.currentText} maxFontSizeMultiplier={FONT_SCALE}>
          {T.useCurrent}
        </Text>
        {note ? (
          <Text style={s.currentNote} maxFontSizeMultiplier={FONT_SCALE} testID="home-location-perm-note">
            {note}
          </Text>
        ) : null}
      </Pressable>
      <Text style={s.orPick} maxFontSizeMultiplier={FONT_SCALE}>
        {T.orPick}
      </Text>
      <ScrollView style={s.list} showsVerticalScrollIndicator={false} testID="home-location-gov-list">
        {governorates.isPending ? (
          <ActivityIndicator style={s.loading} color={Colors.primary} />
        ) : governorates.isError ? (
          <LoadError onRetry={() => void governorates.refetch()} />
        ) : (
          (governorates.data ?? []).map((g) => (
            <GovernorateRow
              key={g.id}
              governorate={g}
              open={openGov === g.id}
              selectedWilayaId={selectedWilayaId}
              onToggle={toggle}
              onPick={onPickWilaya}
            />
          ))
        )}
      </ScrollView>
    </View>
  )
}

const GovernorateRow = memo(function GovernorateRow({
  governorate,
  open,
  selectedWilayaId,
  onToggle,
  onPick,
}: {
  governorate: GovernorateRef
  open: boolean
  selectedWilayaId: number | null
  onToggle: (id: number) => void
  onPick: HomeLocationState['pickWilaya']
}) {
  return (
    <View style={s.govRow}>
      <Pressable
        style={s.govHead}
        onPress={() => onToggle(governorate.id)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        testID={`home-location-gov-${governorate.id}`}
      >
        <Text style={s.govName} maxFontSizeMultiplier={FONT_SCALE}>
          {governorate.nameAr}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textMuted} />
      </Pressable>
      {open ? <Wilayas governorate={governorate} selectedWilayaId={selectedWilayaId} onPick={onPick} /> : null}
    </View>
  )
})

function Wilayas({
  governorate,
  selectedWilayaId,
  onPick,
}: {
  governorate: GovernorateRef
  selectedWilayaId: number | null
  onPick: HomeLocationState['pickWilaya']
}) {
  const wilayas = useQuery({
    queryKey: homeLocationKeys.wilayas(governorate.id),
    queryFn: () => locationsApi.getWilayas(governorate.id),
    staleTime: Infinity,
  })
  if (wilayas.isPending) return <ActivityIndicator style={s.loading} color={Colors.primary} />
  if (wilayas.isError) return <LoadError onRetry={() => void wilayas.refetch()} />
  return (
    <View style={s.chips}>
      {(wilayas.data ?? []).map((w: WilayaRef) => {
        const on = w.id === selectedWilayaId
        return (
          <Pressable
            key={w.id}
            style={[s.chip, on && s.chipOn]}
            onPress={() =>
              onPick({ wilayaId: w.id, wilayaName: w.nameAr, governorateId: governorate.id, governorateName: governorate.nameAr })
            }
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            testID={`home-location-wilaya-${w.id}`}
          >
            <Text style={s.chipText} maxFontSizeMultiplier={FONT_SCALE}>
              {w.nameAr}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={s.error}>
      <Text style={s.errorText} maxFontSizeMultiplier={FONT_SCALE}>
        {T.loadError}
      </Text>
      <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
        <Text style={s.retryText} maxFontSizeMultiplier={FONT_SCALE}>
          {T.retry}
        </Text>
      </Pressable>
    </View>
  )
}

/** Prototype sizes (px), approved Dec 12. */
const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: Colors.scrimDark50, justifyContent: 'flex-end' },
  panel: {
    maxHeight: '78%',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  introIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.paleMint,
    marginBottom: 10,
  },
  introTitle: { fontFamily: 'Almarai_800ExtraBold', fontSize: 15, lineHeight: 22, color: Colors.text, textAlign: 'center' },
  introBody: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 20,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: Colors.primary,
  },
  primaryBtnText: { fontFamily: 'Almarai_700Bold', fontSize: 13, lineHeight: 20, color: Colors.white },
  outlineBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  outlineBtnText: { fontFamily: 'Almarai_700Bold', fontSize: 13, lineHeight: 20, color: Colors.primary },
  laterBtn: { alignItems: 'center', paddingVertical: 8, marginTop: 4 },
  laterText: { fontFamily: 'Almarai_400Regular', fontSize: 12, lineHeight: 18, color: Colors.textMuted },

  chooser: { flexShrink: 1, minHeight: 0 },
  chooserHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  chooserTitle: { fontFamily: 'Almarai_800ExtraBold', fontSize: 14, lineHeight: 20, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray100Surface,
  },
  chooserBody: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 17,
    color: Colors.textMuted,
    marginBottom: 8,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  currentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.paleMint,
  },
  currentText: { fontFamily: 'Almarai_700Bold', fontSize: 13, lineHeight: 20, color: Colors.primary, textAlign: 'left', writingDirection: 'rtl' },
  currentNote: {
    marginStart: 'auto',
    fontFamily: 'Almarai_400Regular',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.textMuted,
  },
  orPick: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11,
    lineHeight: 16,
    color: Colors.text,
    marginTop: 12,
    marginBottom: 4,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  list: { flexGrow: 0, flexShrink: 1 },
  loading: { paddingVertical: 12 },
  govRow: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  govHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  govName: { fontFamily: 'Almarai_700Bold', fontSize: 12.5, lineHeight: 18, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 10 },
  chip: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: Colors.transparent,
    backgroundColor: Colors.paleMint,
  },
  chipOn: { backgroundColor: Colors.surface, borderColor: Colors.primarySoft32 },
  chipText: { fontFamily: 'Almarai_400Regular', fontSize: 11, lineHeight: 16, color: Colors.primary },
  error: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  errorText: { fontFamily: 'Almarai_400Regular', fontSize: 12, lineHeight: 18, color: Colors.textMuted },
  retryText: { fontFamily: 'Almarai_700Bold', fontSize: 12, lineHeight: 18, color: Colors.primary },
})
