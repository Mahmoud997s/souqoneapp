import React from 'react'
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { useIsFocused } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'
import { BrandFillTokens } from '../../constants/gradients'
import { BrandHeaderTokens, TopBarTokens } from '../../constants/topBarTokens'
import type { GlassSupport } from './glassSupport'
import { GlassFace } from './GlassFace'
import { BrandFill } from '../ui/BrandFill'
import { PressHaptics } from '../../utils/pressHaptics'

/** Prototype numbers (approved Dec 14), in px. */
const ROW_H = 44
/** Room under the row. */
const BOTTOM_PAD = 4
/** The fill reaches this far above what the header shows, so its gradient and waves sit where the design has them. */
const FILL_ABOVE = 69
const BTN = 38
const PAD = 12
const GAP = 6
const CENTER_H = 38
const FONT_SCALE = CardSystem.maxFontScale

/** Top of the row: the safe area, or 12 on a phone without one, less 2. */
export function headerRowTop(insetTop: number): number {
  return (insetTop > 0 ? insetTop : 12) - 2
}

export function brandHeaderHeight(insetTop: number): number {
  return headerRowTop(insetTop) + ROW_H + BOTTOM_PAD
}

/** White status bar text over the brand header while its page is on screen. */
export function BrandStatusBar() {
  const focused = useIsFocused()
  return focused ? <StatusBar barStyle="light-content" /> : null
}

/** A round glass button on the brand header (chat, bell, back, share, favourite). */
export const BrandHeaderButton = React.memo(function BrandHeaderButton({
  testID,
  label,
  icon,
  iconColor = Colors.primary,
  busy = false,
  glassSupport,
  onPress,
  children,
}: {
  testID: string
  label: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  iconColor?: string
  /** Shows a spinner in place of the icon and takes no taps (a favourite being saved). */
  busy?: boolean
  glassSupport: GlassSupport
  onPress: () => void
  /** Drawn over the button (a badge). */
  children?: React.ReactNode
}) {
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.circle, pressed && s.pressed]}
      onPress={onPress}
      onPressIn={PressHaptics.button}
      disabled={busy}
      hitSlop={TopBarTokens.buttonHitSlop}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={busy ? { busy: true, disabled: true } : undefined}
    >
      <GlassFace support={glassSupport} radius={BTN / 2} testID={`${testID}-face`} />
      {busy ? (
        <ActivityIndicator size="small" color={Colors.primary} />
      ) : (
        <Ionicons name={icon} size={TopBarTokens.buttonIconSize} color={iconColor} />
      )}
      {children}
    </Pressable>
  )
})

/** The header's brand fill with its thin bottom edge. */
export const BrandHeaderFill = React.memo(function BrandHeaderFill({ insetTop, testID }: { insetTop: number; testID: string }) {
  const { width } = useWindowDimensions()
  const height = brandHeaderHeight(insetTop)
  return (
    <View style={[s.fillClip, { height }]} pointerEvents="none">
      <View style={[s.fill, { height: height + FILL_ABOVE, top: -FILL_ABOVE }]} testID={testID}>
        <BrandFill width={width} height={height + FILL_ABOVE} />
        <View style={s.fillEdge} />
      </View>
    </View>
  )
})

/** The white title on the brand fill, with its smaller line under it (messages, chat room). */
export function BrandHeaderTitle({
  title,
  subtitle,
  titleTestID,
  subtitleTestID,
}: {
  title: string
  subtitle?: string | null
  titleTestID?: string
  subtitleTestID?: string
}) {
  return (
    <>
      <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE} testID={titleTestID}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={s.subtitle} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE} testID={subtitleTestID}>
          {subtitle}
        </Text>
      ) : null}
    </>
  )
}

/** The header's row: a start control, the middle, and the end controls, on the prototype's grid. */
export function BrandHeaderRow({
  top,
  start,
  center,
  end,
}: {
  top: number
  start?: React.ReactNode
  center?: React.ReactNode
  end?: React.ReactNode
}) {
  return (
    <View style={[s.row, { marginTop: top }]} pointerEvents="box-none">
      {start}
      <View style={s.center} pointerEvents="box-none">
        {center}
      </View>
      {end ? <View style={s.endGroup}>{end}</View> : null}
    </View>
  )
}

const onBrandText = {
  textShadowColor: BrandHeaderTokens.textShadowColor,
  textShadowOffset: BrandHeaderTokens.textShadowOffset,
  textShadowRadius: BrandHeaderTokens.textShadowRadius,
} as const

const s = StyleSheet.create({
  fillClip: { position: 'absolute', top: 0, start: 0, end: 0, overflow: 'hidden' },
  fill: { position: 'absolute', start: 0, end: 0 },
  fillEdge: { position: 'absolute', start: 0, end: 0, bottom: 0, height: 1, backgroundColor: BrandFillTokens.edgeColor },
  row: { flexDirection: 'row', alignItems: 'center', height: ROW_H, paddingHorizontal: PAD, gap: GAP },
  center: { flex: 1, height: CENTER_H, justifyContent: 'center' },
  title: {
    fontFamily: TopBarTokens.titleFontFamily,
    fontSize: TopBarTokens.titleFontSize,
    lineHeight: TopBarTokens.titleLineHeight,
    color: BrandHeaderTokens.titleColor,
    textAlign: 'left',
    writingDirection: 'rtl',
    ...onBrandText,
  },
  subtitle: {
    fontFamily: TopBarTokens.subTitleFontFamily,
    fontSize: TopBarTokens.subTitleFontSize,
    lineHeight: TopBarTokens.subTitleLineHeight,
    color: BrandHeaderTokens.subtitleColor,
    textAlign: 'left',
    writingDirection: 'rtl',
    ...onBrandText,
  },
  endGroup: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  circle: { width: BTN, height: BTN, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.94 }] },
})
