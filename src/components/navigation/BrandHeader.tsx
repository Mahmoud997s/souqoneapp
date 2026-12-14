import React, { useState } from 'react'
import { ActivityIndicator, I18nManager, Pressable, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { useIsFocused } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import Svg, { Path } from 'react-native-svg'
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'
import { BrandFillTokens } from '../../constants/gradients'
import { BrandHeaderTokens, TopBarTokens } from '../../constants/topBarTokens'
import { HEADER_FOLLOW_SPRING, HEADER_SNAP, headerProgress, lerp, motionCeiling } from '../../features/home/utils/homeHeaderMotion'
import type { GlassSupport } from './glassSupport'
import { GlassFace } from './GlassFace'
import { BrandFill, HEADER_WAVES } from '../ui/BrandFill'
import { NotificationBellBadge } from '../ui/NotificationBellBadge'
import { PressHaptics } from '../../utils/pressHaptics'

/** Prototype numbers (approved Dec 14), in px. */
const ROW_H = 44
/** Search row: 8 above the 44 bar, 17 under it. */
const ROW2_H = 69
/** Room under the last row, so the folded header ends 7 under the search pill or tabs (3 + 4). */
const BOTTOM_PAD = 4
/** Room between the open header and the page content under it. */
const CONTENT_GAP = 12
const BTN = 38
const PAD = 12
const GAP = 6
const BAR_H = 44
const BAR_H_COMPACT = 38
/** The search bar's inside: side padding, gap, and its icon open and folded. */
const SEARCH_PAD = 12
const SEARCH_GAP = 8
const SEARCH_ICON = 18
const SEARCH_ICON_COMPACT = 16
/** The placeholder is laid out once at its open size and scaled to the folded size. */
const SEARCH_TEXT = 13
const SEARCH_TEXT_COMPACT = 12
const FONT_SCALE = CardSystem.maxFontScale

/** The layout numbers a screen needs to place its own rows on the header (the home's section tabs). */
export const BrandHeaderLayout = {
  rowHeight: ROW_H,
  searchRowHeight: ROW2_H,
  padding: PAD,
  gap: GAP,
  button: BTN,
  compactBarHeight: BAR_H_COMPACT,
  searchPadding: SEARCH_PAD,
  searchGap: SEARCH_GAP,
  searchIconCompact: SEARCH_ICON_COMPACT,
  searchTextCompact: SEARCH_TEXT_COMPACT,
} as const

/** The open header's wavy edge (prototype `.sq-wave`, 400 x 10): the page colour under the curve, a white rim on it. */
const WAVE_POINTS =
  '0 2.80 L8 3.07 L16 3.82 L24 4.86 L32 5.94 L40 6.78 L48 7.18 L56 7.05 L64 6.40 L72 5.41 L80 4.32 L88 3.40 ' +
  'L96 2.87 L104 2.87 L112 3.40 L120 4.32 L128 5.41 L136 6.40 L144 7.05 L152 7.18 L160 6.78 L168 5.94 L176 4.86 ' +
  'L184 3.82 L192 3.07 L200 2.80 L208 3.07 L216 3.82 L224 4.86 L232 5.94 L240 6.78 L248 7.18 L256 7.05 L264 6.40 ' +
  'L272 5.41 L280 4.32 L288 3.40 L296 2.87 L304 2.87 L312 3.40 L320 4.32 L328 5.41 L336 6.40 L344 7.05 L352 7.18 ' +
  'L360 6.78 L368 5.94 L376 4.86 L384 3.82 L392 3.07 L400 2.80'
const WAVE_FILL = `M0 10 L${WAVE_POINTS} L400 10 Z`
const WAVE_RIM = `M${WAVE_POINTS}`

/** Top of the first row: the safe area, or 12 on a phone without one, less 2 (content 8 higher than before). */
export function headerRowTop(insetTop: number): number {
  'worklet'
  return (insetTop > 0 ? insetTop : 12) - 2
}

/** Full height of the open header. */
export function headerFullHeight(insetTop: number): number {
  'worklet'
  return headerRowTop(insetTop) + ROW_H + ROW2_H + BOTTOM_PAD
}

/** Height of the folded header (its second state): one row, the search bar risen into it. */
export function headerFoldedHeight(insetTop: number): number {
  'worklet'
  return headerRowTop(insetTop) + ROW_H + BOTTOM_PAD
}

/** Where a page's content starts: 12 under the open header, the same on every page that has it. */
export function headerContentTop(insetTop: number): number {
  return headerFullHeight(insetTop) + CONTENT_GAP
}

/**
 * Where the header's bottom edge is at a given motion (worklet): the search row
 * folds away as the bar rises, and an extra row (the home's section tabs) can
 * open under it. The fill moves to it with a transform.
 */
export function headerLiveHeight(insetTop: number, barProgress: number, extraRowHeight: number): number {
  'worklet'
  return headerRowTop(insetTop) + ROW_H + ROW2_H * (1 - barProgress) + BOTTOM_PAD + extraRowHeight
}

/**
 * The scroll the header follows (plan 6.6): a short spring, or the raw scroll with
 * reduced motion, kept under the highest point the motion cares about. Give the
 * home's grid height so the follow covers the grid fold too.
 */
export function useHeaderMotion(scrollY: SharedValue<number>, gridHeight?: SharedValue<number>): SharedValue<number> {
  const reduceMotion = useReducedMotion()
  const motionY = useSharedValue(0)
  useAnimatedReaction(
    () => Math.min(Math.max(scrollY.value, 0), gridHeight ? motionCeiling(gridHeight.value) : HEADER_SNAP + 1),
    (y) => {
      motionY.value = reduceMotion ? y : withSpring(y, HEADER_FOLLOW_SPRING)
    },
    [reduceMotion],
  )
  return motionY
}

/** A yes/no read on the UI thread (`read` must be a worklet), mirrored to React state only when it flips. */
export function useWorkletFlag(read: () => boolean, initial: boolean): boolean {
  const [on, setOn] = useState(initial)
  useAnimatedReaction(read, (now, prev) => {
    if (now !== prev) runOnJS(setOn)(now)
  })
  return on
}

/** White status bar text over the brand header while its page is on screen. */
export function BrandStatusBar() {
  const focused = useIsFocused()
  return focused ? <StatusBar barStyle="light-content" backgroundColor="transparent" translucent /> : null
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

/**
 * The header's brand fill with its thin bottom edge. It is always drawn at the
 * open header's height, so its gradient and waves are the same on every page;
 * a header shorter than that (the folded one) shows its lower part.
 */
export const BrandHeaderFill = React.memo(function BrandHeaderFill({
  insetTop,
  height,
  motionStyle,
  testID,
  children,
}: {
  insetTop: number
  /** The height that shows. */
  height: number
  /** Moves the fill with the open header's motion (a transform, never a new height). */
  motionStyle?: React.ComponentProps<typeof Animated.View>['style']
  testID: string
  /** Drawn on the fill's bottom edge (the open header's wavy edge). */
  children?: React.ReactNode
}) {
  const { width } = useWindowDimensions()
  const fullH = headerFullHeight(insetTop)
  return (
    <View style={[s.fillClip, { height }]} pointerEvents="none">
      <Animated.View style={[s.fillFull, { height: fullH, top: height - fullH }, motionStyle]} testID={testID}>
        <BrandFill width={width} height={fullH} waves={HEADER_WAVES} />
        <View style={s.fillEdge} />
        {children}
      </Animated.View>
    </View>
  )
})

/** The white title on the brand fill, with its smaller line under it (home, section pages, messages, chat room). */
export function BrandHeaderTitle({
  title,
  subtitle,
  accessory,
  titleTestID,
  subtitleTestID,
}: {
  title: string
  subtitle?: string | null
  /** Drawn after the line under the title (the home's location chevron). */
  accessory?: React.ReactNode
  titleTestID?: string
  subtitleTestID?: string
}) {
  return (
    <>
      <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE} testID={titleTestID}>
        {title}
      </Text>
      {subtitle || accessory ? (
        <View style={s.subRow} pointerEvents="box-none">
          {subtitle ? (
            <Text style={s.subtitle} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE} testID={subtitleTestID}>
              {subtitle}
            </Text>
          ) : null}
          {accessory}
        </View>
      ) : null}
    </>
  )
}

/** The header's first row: a start control, the middle, and the end controls, on the prototype's grid. */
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
    <View style={[s.row1, { marginTop: top }]} pointerEvents="box-none">
      {start}
      <View style={s.center} pointerEvents="box-none">
        {center}
      </View>
      {end ? <View style={s.endGroup}>{end}</View> : null}
    </View>
  )
}

export interface BrandHeaderProps {
  /** Scroll as the header follows it (springy, or raw with reduced motion). */
  motionY: SharedValue<number>
  insetTop: number
  glassSupport: GlassSupport
  /** Start of the first row: the logo on home, the back button on a section page. */
  leading: React.ReactNode
  title: string
  subtitle: string
  /** Shown after the subtitle on the same line (the home's place pill). */
  subtitleAccessory?: React.ReactNode
  searchPlaceholder: string
  /** What VoiceOver says for the search bar; the placeholder when left out. */
  searchLabel?: string
  onSearchPress: () => void
  unreadCount: number
  onChatPress: () => void
  onBellPress: () => void
  /** Height of an extra row open under the closed header right now, in px (the home's section tabs). */
  extraRowHeight?: SharedValue<number>
  /** Start of every testID in the header, e.g. `smart-home`. */
  testID: string
  /** Rows drawn on the header after the search bar (the home's section tabs). */
  children?: React.ReactNode
}

/**
 * The brand header (prototype "sq-header", approved Dec 14), shared by the home
 * and the section pages: the brand fill with the browse button's waves, a wavy
 * bottom edge at rest, and glass controls on it. The leading control, the title
 * and its subtitle, chat and bell in the first row; one search bar that starts
 * in the second row and rises into the title's place as the page scrolls. The
 * header is laid out once: the fill follows the motion with a transform, never
 * a new height.
 */
export const BrandHeader = React.memo(function BrandHeader({
  motionY,
  insetTop,
  glassSupport,
  leading,
  title,
  subtitle,
  subtitleAccessory,
  searchPlaceholder,
  searchLabel,
  onSearchPress,
  unreadCount,
  onChatPress,
  onBellPress,
  extraRowHeight,
  testID,
  children,
}: BrandHeaderProps) {
  const { width } = useWindowDimensions()
  const rowTop = headerRowTop(insetTop)
  const fullH = headerFullHeight(insetTop)

  const p = useDerivedValue(() => headerProgress(motionY.value))

  // The fill is drawn once at the open height and slides up to the live edge.
  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(0, headerLiveHeight(insetTop, p.value.bar, extraRowHeight?.value ?? 0) - fullH) }],
  }))

  // The wavy edge shows only at rest at the top, fading in and out (prototype `.is-rest`).
  const waveOpacity = useSharedValue(1)
  useAnimatedReaction(
    () => motionY.value <= 1,
    (rest, prev) => {
      if (rest !== prev) {
        waveOpacity.value = withTiming(rest ? 1 : 0, {
          duration: BrandHeaderTokens.waveFadeMs,
          reduceMotion: ReduceMotion.System,
        })
      }
    },
  )
  const waveStyle = useAnimatedStyle(() => ({ opacity: waveOpacity.value }))

  const titleStyle = useAnimatedStyle(() => ({
    opacity: 1 - p.value.title,
    transform: [{ translateY: -22 * p.value.title }],
  }))

  // The chat button slides into the bell's place as it shrinks and fades. Its slot
  // keeps its size, so the row is not laid out again on every frame; only the
  // (already faded) title area beside it stays wider, which nothing shows.
  const chatShift = (BTN + GAP) * (I18nManager.isRTL ? -1 : 1)
  const chatStyle = useAnimatedStyle(() => {
    const pc = p.value.chat
    return {
      opacity: 1 - pc,
      transform: [{ translateX: chatShift * pc }, { scale: 1 - 0.45 * pc }],
    }
  })

  // The one bar: from the second row (start 16, full width) to the title's slot.
  const barStyle = useAnimatedStyle(() => {
    const pm = p.value.bar
    const pc = p.value.chat
    const centerW = width - 156 + 44 * pc
    const h = lerp(BAR_H, BAR_H_COMPACT, pm)
    return {
      start: lerp(16, PAD + BTN + GAP, pm),
      top: lerp(rowTop + ROW_H + 8, rowTop + (ROW_H - BAR_H_COMPACT) / 2, pm),
      width: lerp(width - 32, centerW, pm),
      height: h,
    }
  })
  // The bar's face follows its corners (a native glass view is not clipped by its parent).
  const barRadiusStyle = useAnimatedStyle(() => {
    const h = lerp(BAR_H, BAR_H_COMPACT, p.value.bar)
    return { borderRadius: lerp(12, h / 2, p.value.bar) }
  })
  const barIconStyle = useAnimatedStyle(() => ({ transform: [{ scale: lerp(1, SEARCH_ICON_COMPACT / SEARCH_ICON, p.value.bar) }] }))
  const barTextStyle = useAnimatedStyle(() => ({ transform: [{ scale: lerp(1, SEARCH_TEXT_COMPACT / SEARCH_TEXT, p.value.bar) }] }))
  const filterStyle = useAnimatedStyle(() => ({ borderRadius: lerp(8, 14, p.value.bar) }))

  return (
    <View style={[s.shell, { height: fullH }]} testID={`${testID}-header`} pointerEvents="box-none">
      <BrandHeaderFill insetTop={insetTop} height={fullH} motionStyle={fillStyle} testID={`${testID}-header-fill`}>
        <Animated.View style={[s.wave, waveStyle]} testID={`${testID}-header-wave`}>
          <Svg width={width} height={BrandHeaderTokens.waveHeight} viewBox="0 0 400 10" preserveAspectRatio="none">
            <Path d={WAVE_FILL} fill={Colors.homeBg} />
            <Path d={WAVE_RIM} fill="none" stroke={BrandHeaderTokens.waveRimColor} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </Svg>
        </Animated.View>
      </BrandHeaderFill>

      <BrandHeaderRow
        top={rowTop}
        start={leading}
        center={
          <View style={s.titleClip} pointerEvents="box-none">
            <Animated.View style={[s.titleCol, titleStyle]} pointerEvents="box-none">
              <BrandHeaderTitle title={title} subtitle={subtitle} accessory={subtitleAccessory} />
            </Animated.View>
          </View>
        }
        end={
          <>
            <Animated.View style={[s.chatWrap, chatStyle]}>
              <BrandHeaderButton
                testID={`${testID}-chat-btn`}
                label="المحادثات"
                icon="chatbubble-ellipses-outline"
                glassSupport={glassSupport}
                onPress={onChatPress}
              />
            </Animated.View>
            <BrandHeaderButton
              testID={`${testID}-bell-btn`}
              label={unreadCount > 0 ? `الإشعارات، ${unreadCount} غير مقروءة` : 'الإشعارات'}
              icon="notifications-outline"
              glassSupport={glassSupport}
              onPress={onBellPress}
            >
              <NotificationBellBadge count={unreadCount} testID={`${testID}-bell-badge`} />
            </BrandHeaderButton>
          </>
        }
      />

      <Animated.View style={[s.bar, barStyle]}>
        <GlassFace support={glassSupport} radiusStyle={barRadiusStyle} testID={`${testID}-search-face`} />
        <Pressable
          style={s.barPress}
          onPress={onSearchPress}
          onPressIn={PressHaptics.button}
          accessibilityRole="search"
          accessibilityLabel={searchLabel ?? searchPlaceholder}
          testID={`${testID}-search`}
        >
          <Animated.View style={barIconStyle}>
            <Ionicons name="search" size={SEARCH_ICON} color={Colors.primary} style={s.searchIcon} />
          </Animated.View>
          <Animated.Text style={[s.placeholder, barTextStyle]} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
            {searchPlaceholder}
          </Animated.Text>
          <Animated.View style={[s.filter, filterStyle]} testID={`${testID}-search-filter`}>
            <Ionicons name="options-outline" size={16} color={Colors.primary} />
          </Animated.View>
        </Pressable>
      </Animated.View>

      {children}
    </View>
  )
})

const onBrandText = {
  textShadowColor: BrandHeaderTokens.textShadowColor,
  textShadowOffset: BrandHeaderTokens.textShadowOffset,
  textShadowRadius: BrandHeaderTokens.textShadowRadius,
} as const

const s = StyleSheet.create({
  shell: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 50,
  },
  fillClip: { position: 'absolute', top: 0, start: 0, end: 0, overflow: 'hidden' },
  fillFull: { position: 'absolute', start: 0, end: 0 },
  fillEdge: { position: 'absolute', start: 0, end: 0, bottom: 0, height: 1, backgroundColor: BrandFillTokens.edgeColor },
  wave: { position: 'absolute', start: 0, end: 0, bottom: 0, height: BrandHeaderTokens.waveHeight },
  row1: { flexDirection: 'row', alignItems: 'center', height: ROW_H, paddingHorizontal: PAD, gap: GAP },
  center: { flex: 1, height: BAR_H_COMPACT, justifyContent: 'center' },
  titleClip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  titleCol: { ...StyleSheet.absoluteFill, justifyContent: 'center', paddingHorizontal: 2 },
  title: {
    fontFamily: TopBarTokens.titleFontFamily,
    fontSize: TopBarTokens.titleFontSize,
    lineHeight: TopBarTokens.titleLineHeight,
    color: BrandHeaderTokens.titleColor,
    textAlign: 'left',
    writingDirection: 'rtl',
    ...onBrandText,
  },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  subtitle: {
    flexShrink: 1,
    fontFamily: TopBarTokens.subTitleFontFamily,
    fontSize: TopBarTokens.subTitleFontSize,
    lineHeight: TopBarTokens.subTitleLineHeight,
    color: BrandHeaderTokens.subtitleColor,
    textAlign: 'left',
    writingDirection: 'rtl',
    ...onBrandText,
  },
  endGroup: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  chatWrap: { width: BTN, height: BTN },
  circle: { width: BTN, height: BTN, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.94 }] },
  bar: { position: 'absolute' },
  barPress: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: SEARCH_PAD, gap: SEARCH_GAP },
  searchIcon: { opacity: TopBarTokens.searchIconOpacity },
  placeholder: {
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: SEARCH_TEXT,
    lineHeight: 18,
    transformOrigin: I18nManager.isRTL ? 'right center' : 'left center',
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  filter: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BrandHeaderTokens.filterBg,
    borderWidth: 1,
    borderColor: BrandHeaderTokens.filterBorderColor,
  },
})
