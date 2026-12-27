import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { DETAIL_BAR } from '../../../../constants/bottomBarTokens'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { createShadow } from '../../../../constants/shadows'
import { Typography } from '../../../../constants/typography'
import { WHITE_BAR } from '../../../../constants/whiteBar'
import { DETAIL } from '../parts/detailTokens'

/** The bar that stands under the page. */
export function BottomBar({ children, testID }: { children: React.ReactNode; testID: string }) {
  const insets = useSafeAreaInsets()
  return (
    <View testID={testID} style={[s.dock, { paddingBottom: Math.max(insets.bottom, DETAIL.inner) }]}>
      <View style={s.bar}>{children}</View>
    </View>
  )
}

const LOOKS = {
  main: { ground: Colors.primaryStrong, edge: Colors.primaryStrong, ink: Colors.white },
  soft: { ground: Colors.cardSoftSurface, edge: Colors.homeEdge, ink: Colors.cardTitle },
  mint: { ground: Colors.cardMintSurface, edge: Colors.cardDivider, ink: Colors.primaryStrong },
  dark: { ground: Colors.cardTitle, edge: Colors.cardTitle, ink: Colors.white },
  danger: { ground: Colors.dangerBg, edge: Colors.dangerBorder, ink: Colors.error },
} as const

export interface BarButtonProps {
  testID: string
  label: string
  /** What a screen reader says, where the button has no room for all of it. */
  spoken?: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  onPress: () => void
  look?: keyof typeof LOOKS
  isBusy?: boolean
  isDisabled?: boolean
  /** A square button that shows its icon alone. */
  isIconOnly?: boolean
}

export function BarButton(props: BarButtonProps) {
  const { testID, label, spoken = label, icon, onPress, look = 'main', isBusy = false, isDisabled = false, isIconOnly = false } = props
  const { ground, edge, ink } = LOOKS[look]
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: ground, borderColor: edge },
        isIconOnly ? s.square : s.wide,
        (pressed || isDisabled) && s.faded,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled: isDisabled, busy: isBusy }}
    >
      {isBusy ? (
        <ActivityIndicator size="small" color={ink} testID={`${testID}-spinner`} />
      ) : (
        <>
          <Ionicons name={icon} size={18} color={ink} />
          {isIconOnly ? null : (
            <Text style={[s.words, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {label}
            </Text>
          )}
        </>
      )}
    </Pressable>
  )
}

const s = StyleSheet.create({
  dock: { paddingHorizontal: DETAIL.pageSide, paddingTop: DETAIL_BAR.dockTop },
  // The same floating white bar as the app's own bottom bar.
  bar: {
    flexDirection: 'row',
    gap: 8,
    padding: DETAIL_BAR.padding,
    borderRadius: WHITE_BAR.radius,
    borderWidth: DETAIL_BAR.border,
    borderColor: Colors.barEdge,
    backgroundColor: Colors.white,
    ...createShadow({ color: Colors.barShadow, offsetY: 6, opacity: 0.1, radius: 12, elevation: 6 }),
  },
  button: {
    minHeight: DETAIL_BAR.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 17,
    borderWidth: 1,
  },
  wide: { flex: 1, paddingHorizontal: 8 },
  square: { width: DETAIL_BAR.button },
  faded: { opacity: 0.6 },
  words: { flexShrink: 1, ...Typography.label.bold, writingDirection: 'rtl' },
})
