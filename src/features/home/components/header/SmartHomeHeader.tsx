import React, { useState } from 'react'
import { I18nManager, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import Svg, { Path } from 'react-native-svg'
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { CardSystem } from '../../../../constants/cardSystem'
import { BrandFillTokens } from '../../../../constants/gradients'
import { BrandHeaderTokens, TopBarTokens } from '../../../../constants/topBarTokens'
import type { GlassSupport } from '../../../../components/navigation/glassSupport'
import { BrandGlassFace } from '../../../../components/navigation/BrandGlassFace'
import { BrandFill, HEADER_WAVES } from '../../../../components/ui/BrandFill'
import { NotificationBellBadge } from '../../../../components/ui/NotificationBellBadge'
import { HOME_CATEGORIES, type HomeCategoryItem } from '../../../../constants/homeCategories'
import {
  HEADER_TABS_H,
  easeBack,
  easeInOut,
  foldProgress,
  headerProgress,
  lerp,
  tabFold,
  tabsOpen,
} from '../../utils/homeHeaderMotion'

/** Prototype numbers (approved Dec 14), in px. */
const ROW_H = 44
/** Search row: 8 above the 44 bar, 17 under it. */
const ROW2_H = 69
/** Room under the last row, so the folded header ends 7 under the search pill or tabs (3 + 4). */
const BOTTOM_PAD = 4
const BTN = 38
const LOGO_IMG = 31
const PAD = 12
const GAP = 6
const BAR_H = 44
const BAR_H_COMPACT = 38
const TAB_H = 30
const LOC_H = 16
const SEARCH_PLACEHOLDER = 'عن ماذا تبحث اليوم؟ (سيارات، معدات، قطع غيار...)'
const FONT_SCALE = CardSystem.maxFontScale
/** The pill is 16 high; a finger needs more room (Apple: 44). */
const LOC_HIT_SLOP = { top: 14, bottom: 14, left: 6, right: 6 }
const LOGO_ASSET = require('../../../../../assets/images/auth-logo-ring.png')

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

/** Full height of the open header; the list starts 12 below it. */
export function headerFullHeight(insetTop: number): number {
  'worklet'
  return headerRowTop(insetTop) + ROW_H + ROW2_H + BOTTOM_PAD
}

/**
 * Where the header's bottom edge is at a given motion (worklet): the search row
 * folds away as the bar rises, and the section tabs open after the grid fold.
 * The fill moves to it with a transform, and the new-ads pill sits under it.
 */
export function headerLiveHeight(insetTop: number, barProgress: number, tabsProgress: number): number {
  'worklet'
  return headerRowTop(insetTop) + ROW_H + ROW2_H * (1 - barProgress) + BOTTOM_PAD + HEADER_TABS_H * tabsProgress
}

export interface SmartHomeHeaderProps {
  /** Scroll as the header follows it (springy, or raw with reduced motion). */
  motionY: SharedValue<number>
  gridHeight: SharedValue<number>
  insetTop: number
  userName: string | null
  unreadCount: number
  glassSupport: GlassSupport
  /** A tile or tab was tapped: open that section's page. */
  onCategoryPress: (category: HomeCategoryItem) => void
  onSearchPress: () => void
  onChatPress: () => void
  onBellPress: () => void
  /** The home's place (plan D15): the server's nearest wilaya, a picked one, or "حدد موقعك". */
  locationLabel: string
  /** Opens the place chooser. */
  onLocationPress: () => void
}

/**
 * Smart home header (prototype "sq-header", approved Dec 14): the brand fill
 * with the browse button's waves, a wavy bottom edge at rest, and glass
 * controls on it. Logo, title and the place pill, chat and bell in the first
 * row; one search bar that starts in the second row and rises into the title's
 * place as the page scrolls; and the section tabs that open under it once the
 * page grid has folded away. The header is laid out once: the fill follows the
 * motion with a transform, never a new height.
 */
export const SmartHomeHeader = React.memo(function SmartHomeHeader({
  motionY,
  gridHeight,
  insetTop,
  userName,
  unreadCount,
  glassSupport,
  onCategoryPress,
  onSearchPress,
  onChatPress,
  onBellPress,
  locationLabel,
  onLocationPress,
}: SmartHomeHeaderProps) {
  const { width } = useWindowDimensions()
  const rowTop = headerRowTop(insetTop)
  const fullH = headerFullHeight(insetTop)

  const p = useDerivedValue(() => headerProgress(motionY.value))
  const fold = useDerivedValue(() => foldProgress(motionY.value, gridHeight.value))

  // The fill is drawn once at the open height and slides up to the live edge.
  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(0, headerLiveHeight(insetTop, p.value.bar, tabsOpen(fold.value)) - fullH) }],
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
  const barIconStyle = useAnimatedStyle(() => ({ transform: [{ scale: lerp(1, 16 / 18, p.value.bar) }] }))
  const barTextStyle = useAnimatedStyle(() => ({ fontFamily: 'Almarai_400Regular', fontSize: lerp(13, 12, p.value.bar) }))
  const filterStyle = useAnimatedStyle(() => ({ borderRadius: lerp(8, 14, p.value.bar) }))

  // The tabs row sits under the first row once the search row has folded, and opens
  // like a drawer (prototype `.sq-tabsclip`): the window grows, the tabs stay put.
  const tabsRowStyle = useAnimatedStyle(() => ({
    opacity: fold.value > 0 ? 1 : 0,
    transform: [{ translateY: ROW2_H * (1 - p.value.bar) - HEADER_TABS_H * (1 - tabsOpen(fold.value)) }],
  }))
  const tabsInnerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: HEADER_TABS_H * (1 - tabsOpen(fold.value)) }],
  }))

  return (
    <View style={[s.shell, { height: fullH }]} testID="smart-home-header" pointerEvents="box-none">
      <Animated.View style={[s.fill, { height: fullH }, fillStyle]} pointerEvents="none" testID="smart-home-header-fill">
        <BrandFill width={width} height={fullH} waves={HEADER_WAVES} />
        <View style={s.fillEdge} />
        <Animated.View style={[s.wave, waveStyle]} testID="smart-home-header-wave">
          <Svg width={width} height={BrandHeaderTokens.waveHeight} viewBox="0 0 400 10" preserveAspectRatio="none">
            <Path d={WAVE_FILL} fill={Colors.homeBg} />
            <Path d={WAVE_RIM} fill="none" stroke={BrandHeaderTokens.waveRimColor} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </Svg>
        </Animated.View>
      </Animated.View>

      <View style={[s.row1, { marginTop: rowTop }]} pointerEvents="box-none">
        <View style={s.logo} accessible accessibilityRole="image" accessibilityLabel="سوق ون" testID="smart-home-logo">
          <BrandGlassFace support={glassSupport} radius={BTN / 2} borderWidth={BrandHeaderTokens.logoBorderWidth} testID="smart-home-logo-face" />
          <Image source={LOGO_ASSET} style={s.logoImg} contentFit="contain" />
        </View>
        <View style={s.center} pointerEvents="box-none">
          <Animated.View style={[s.titleCol, titleStyle]} pointerEvents="box-none">
            <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
              ســوق ون
            </Text>
            <View style={s.subRow} pointerEvents="box-none">
              <Text style={s.hello} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
                {`أهلاً بك، ${userName || 'ضيف'}`}
              </Text>
              <LocationPill motionY={motionY} label={locationLabel} glassSupport={glassSupport} onPress={onLocationPress} />
            </View>
          </Animated.View>
        </View>
        <View style={s.endGroup}>
          <Animated.View style={[s.chatWrap, chatStyle]}>
            <CircleButton
              testID="smart-home-chat-btn"
              label="المحادثات"
              icon="chatbubble-ellipses-outline"
              glassSupport={glassSupport}
              onPress={onChatPress}
            />
          </Animated.View>
          <View>
            <CircleButton
              testID="smart-home-bell-btn"
              label={unreadCount > 0 ? `الإشعارات، ${unreadCount} غير مقروءة` : 'الإشعارات'}
              icon="notifications-outline"
              glassSupport={glassSupport}
              onPress={onBellPress}
            />
            <NotificationBellBadge count={unreadCount} testID="smart-home-bell-badge" />
          </View>
        </View>
      </View>

      <Animated.View style={[s.bar, barStyle]}>
        <BrandGlassFace support={glassSupport} radiusStyle={barRadiusStyle} testID="smart-home-search-face" />
        <Pressable
          style={s.barPress}
          onPress={onSearchPress}
          accessibilityRole="search"
          accessibilityLabel="ابحث في سوق ون"
          testID="smart-home-search"
        >
          <Animated.View style={barIconStyle}>
            <Ionicons name="search" size={18} color={Colors.primary} style={s.searchIcon} />
          </Animated.View>
          <Animated.Text style={[s.placeholder, barTextStyle]} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
            {SEARCH_PLACEHOLDER}
          </Animated.Text>
          <Animated.View style={[s.filter, filterStyle]} testID="smart-home-search-filter">
            <Ionicons name="options-outline" size={16} color={Colors.primary} />
          </Animated.View>
        </Pressable>
      </Animated.View>

      <Animated.View style={[s.tabsRow, { top: rowTop + ROW_H }, tabsRowStyle]} pointerEvents="box-none">
        <Animated.View style={tabsInnerStyle} pointerEvents="box-none">
          <HeaderTabs fold={fold} glassSupport={glassSupport} onOpen={onCategoryPress} />
        </Animated.View>
      </Animated.View>
    </View>
  )
})

/** A yes/no read on the UI thread (`read` must be a worklet), mirrored to React state only when it flips. */
export function useWorkletFlag(read: () => boolean, initial: boolean): boolean {
  const [on, setOn] = useState(initial)
  useAnimatedReaction(read, (now, prev) => {
    if (now !== prev) runOnJS(setOn)(now)
  })
  return on
}

/**
 * The place pill beside "أهلاً بك" (prototype "sq-loc"): a glass button that
 * opens the place chooser. It takes taps only while the title row is mostly
 * shown; once the search bar rises into that place, the bar takes them.
 */
const LocationPill = React.memo(function LocationPill({
  motionY,
  label,
  glassSupport,
  onPress,
}: {
  motionY: SharedValue<number>
  label: string
  glassSupport: GlassSupport
  onPress: () => void
}) {
  const live = useWorkletFlag(() => {
    'worklet'
    return headerProgress(motionY.value).title < 0.5
  }, true)
  return (
    <Pressable
      style={s.loc}
      onPress={onPress}
      disabled={!live}
      hitSlop={LOC_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={`موقعك: ${label}، اضغط للتغيير`}
      testID="smart-home-location-pill"
    >
      <BrandGlassFace support={glassSupport} radius={LOC_H / 2} testID="smart-home-location-face" />
      <Ionicons name="location-outline" size={10} color={Colors.primaryStrong} />
      <Text style={s.locText} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
        {label}
      </Text>
      <Ionicons name="chevron-down" size={10} color={Colors.primaryStrong} />
    </Pressable>
  )
})

const CircleButton = React.memo(function CircleButton({
  testID,
  label,
  icon,
  glassSupport,
  onPress,
}: {
  testID: string
  label: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  glassSupport: GlassSupport
  onPress: () => void
}) {
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.circle, pressed && s.pressed]}
      onPress={onPress}
      hitSlop={TopBarTokens.buttonHitSlop}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <BrandGlassFace support={glassSupport} radius={BTN / 2} testID={`${testID}-face`} />
      <Ionicons name={icon} size={TopBarTokens.buttonIconSize} color={Colors.primary} />
    </Pressable>
  )
})

/** Header tabs (prototype "sq-tabs"): the grid's entries, each opening its section's page. */
function HeaderTabs({
  fold,
  glassSupport,
  onOpen,
}: {
  fold: SharedValue<number>
  glassSupport: GlassSupport
  onOpen: (category: HomeCategoryItem) => void
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.tabsContent}
      testID="smart-home-header-tabs"
    >
      <View style={s.tabsInner}>
        {HOME_CATEGORIES.map((c, i) => (
          <HeaderTab key={c.id} category={c} index={i} fold={fold} glassSupport={glassSupport} onOpen={onOpen} />
        ))}
      </View>
    </ScrollView>
  )
}

function HeaderTab({
  category,
  index,
  fold,
  glassSupport,
  onOpen,
}: {
  category: HomeCategoryItem
  index: number
  fold: SharedValue<number>
  glassSupport: GlassSupport
  onOpen: (category: HomeCategoryItem) => void
}) {
  const style = useAnimatedStyle(() => {
    const k = tabFold(fold.value, index)
    const e = easeInOut(k)
    return {
      opacity: e,
      transform: [{ translateY: -12 * (1 - e) }, { scale: 0.78 + 0.22 * easeBack(k) }],
    }
  })
  // Taps only once the tab has mostly arrived (prototype: k > .5).
  const live = useWorkletFlag(() => {
    'worklet'
    return tabFold(fold.value, index) > 0.5
  }, false)

  return (
    <Animated.View style={style} pointerEvents={live ? 'auto' : 'none'}>
      <Pressable
        onPress={() => onOpen(category)}
        style={s.tab}
        accessibilityRole="button"
        accessibilityLabel={category.label}
        testID={`smart-home-tab-${category.id}`}
      >
        <BrandGlassFace
          support={glassSupport}
          radius={TAB_H / 2}
          borderColor={category.isAction ? Colors.primarySoft25 : undefined}
          testID={`smart-home-tab-${category.id}-face`}
        />
        <MaterialCommunityIcons name={category.icon} size={15} color={Colors.primary} />
        <Text style={[s.tabText, category.isAction && s.tabTextAction]} maxFontSizeMultiplier={FONT_SCALE}>
          {category.label}
        </Text>
      </Pressable>
    </Animated.View>
  )
}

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
  fill: { position: 'absolute', top: 0, start: 0, end: 0 },
  fillEdge: { position: 'absolute', start: 0, end: 0, bottom: 0, height: 1, backgroundColor: BrandFillTokens.edgeColor },
  wave: { position: 'absolute', start: 0, end: 0, bottom: 0, height: BrandHeaderTokens.waveHeight },
  row1: { flexDirection: 'row', alignItems: 'center', height: ROW_H, paddingHorizontal: PAD, gap: GAP },
  logo: { width: BTN, height: BTN, alignItems: 'center', justifyContent: 'center' },
  logoImg: { width: LOGO_IMG, height: LOGO_IMG },
  center: { flex: 1, height: BAR_H_COMPACT, overflow: 'hidden' },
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
  hello: {
    flexShrink: 1,
    fontFamily: TopBarTokens.subTitleFontFamily,
    fontSize: TopBarTokens.subTitleFontSize,
    lineHeight: TopBarTokens.subTitleLineHeight,
    color: BrandHeaderTokens.subtitleColor,
    textAlign: 'left',
    writingDirection: 'rtl',
    ...onBrandText,
  },
  loc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: LOC_H,
    paddingStart: 6,
    paddingEnd: 7,
    flexShrink: 0,
  },
  locText: { fontFamily: 'Almarai_700Bold', fontSize: 10, lineHeight: 14, color: Colors.primaryStrong },
  endGroup: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  chatWrap: { width: BTN, height: BTN },
  circle: { width: BTN, height: BTN, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.94 }] },
  bar: { position: 'absolute' },
  barPress: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  searchIcon: { opacity: TopBarTokens.searchIconOpacity },
  placeholder: {
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    lineHeight: 18,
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
  tabsRow: { position: 'absolute', start: 0, end: 0, height: HEADER_TABS_H, overflow: 'hidden' },
  tabsContent: { paddingTop: 4, paddingBottom: 3, paddingHorizontal: PAD },
  tabsInner: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  tab: {
    height: TAB_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingStart: 10,
    paddingEnd: 11,
  },
  tabText: { fontFamily: 'Almarai_700Bold', fontSize: 11, lineHeight: 15, color: Colors.text },
  tabTextAction: { fontFamily: 'Almarai_800ExtraBold', color: Colors.primary },
})
