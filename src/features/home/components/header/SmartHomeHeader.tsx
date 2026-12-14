import React, { useState } from 'react'
import {
  I18nManager,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { SearchBarSurface, TopBarTokens } from '../../../../constants/topBarTokens'
import { AuthLogoDisc } from '../../../../components/auth/AuthLogoDisc'
import { ChromeBackdrop } from '../../../../components/chrome/ChromeBackdrop'
import { ShowableGlass } from '../../../../components/chrome/ShowableGlass'
import {
  followEnd,
  followStart,
  handOver,
  lerpRect,
  rectToRect,
  revealTop,
  type ChromeRect,
} from '../../../../components/chrome/rectMorph'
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

type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style']

/** Prototype numbers (approved Dec 12), in px. */
const ROW_H = 44
const ROW2_H = 64
const BTN = 38
const PAD = 12
const GAP = 6
const BAR_H = 44
const BAR_H_COMPACT = 38
const BAR_RADIUS = 12
const BAR_RADIUS_COMPACT = BAR_H_COMPACT / 2
const BAR_PAD = 12
const ICON = 18
const ICON_COMPACT = 16
const ICON_GAP = 8
const FILTER = 28
const FILTER_RADIUS = 8
const FILTER_RADIUS_COMPACT = 14
/** Where the closed bar starts: after the logo. */
const BAR_START_CLOSED = PAD + BTN + GAP
/** The closed bar is this much narrower than the screen with the chat button gone, and 44 more with it. */
const BAR_SIDES_CLOSED = 156
const SEARCH_PLACEHOLDER = 'عن ماذا تبحث اليوم؟ (سيارات، معدات، قطع غيار...)'
const BRAND_BORDER = Colors.primarySoft32
/** The two looks of the field hand over in the middle of the motion, so no edge doubles for long. */
/** Where the field's glass swaps from the wide shape to the pill. */
const SKIN_SWAP = 0.5
/** The wide line of text leaves before the bar has narrowed past the filter button; the short one arrives after. */
const WIDE_TEXT_OUT = 0.5
const SHORT_TEXT_IN = 0.4

/** Top of the first row: the safe area, or 12 on a phone without one, plus 6. */
export function headerRowTop(insetTop: number): number {
  'worklet'
  return (insetTop > 0 ? insetTop : 12) + 6
}

/** Full height of the open header; the list starts 12 below it. */
export function headerFullHeight(insetTop: number): number {
  'worklet'
  return headerRowTop(insetTop) + ROW_H + ROW2_H
}

/**
 * The header's height at a given motion (worklet): the second row folds away as
 * the search bar rises, and the section tabs open after the fold. The backdrop
 * slides to it, and the new-ads pill sits under it.
 */
export function headerLiveHeight(insetTop: number, barProgress: number, tabsProgress: number): number {
  'worklet'
  return headerRowTop(insetTop) + ROW_H + ROW2_H * (1 - barProgress) + HEADER_TABS_H * tabsProgress
}

/** The search bar open, in the second row, full width less 16 each side. */
export function searchBarOpenRect(width: number, insetTop: number): ChromeRect {
  'worklet'
  return { start: 16, top: headerRowTop(insetTop) + ROW_H + 8, width: width - 32, height: BAR_H }
}

/** The search bar closed into the title's place; wider once the chat button has gone (`chat` 0..1). */
export function searchBarClosedRect(width: number, insetTop: number, chat: number): ChromeRect {
  'worklet'
  return {
    start: BAR_START_CLOSED,
    top: headerRowTop(insetTop) + (ROW_H - BAR_H_COMPACT) / 2,
    width: width - BAR_SIDES_CLOSED + 44 * chat,
    height: BAR_H_COMPACT,
  }
}

/** Where the search bar is at this point of the motion. */
export function searchBarRect(width: number, insetTop: number, bar: number, chat: number): ChromeRect {
  'worklet'
  return lerpRect(searchBarOpenRect(width, insetTop), searchBarClosedRect(width, insetTop, chat), bar)
}

export interface SmartHomeHeaderProps {
  /** Scroll as the header follows it (springy, or raw with reduced motion). */
  motionY: SharedValue<number>
  gridHeight: SharedValue<number>
  insetTop: number
  userName: string | null
  unreadCount: number
  /** A tile or tab was tapped: open that section's page. */
  onCategoryPress: (category: HomeCategoryItem) => void
  onSearchPress: () => void
  onChatPress: () => void
  onBellPress: () => void
}

/**
 * Smart home header (plan 6.6, prototype "sq-header"): logo, title and the
 * location pill, chat and bell in the first row; one search bar that starts in
 * the second row and rises into the title's place as the page scrolls; and the
 * category tabs that open under it once the page grid has folded away. Each
 * tab opens its section's page, like the grid tile it stands for.
 *
 * Dec 14: drawn solid (white backdrop, ice controls), and every part of the
 * motion is a transform or an opacity on a view laid out once. Nothing in the
 * header is laid out again while the page scrolls.
 */
export const SmartHomeHeader = React.memo(function SmartHomeHeader({
  motionY,
  gridHeight,
  insetTop,
  userName,
  unreadCount,
  onCategoryPress,
  onSearchPress,
  onChatPress,
  onBellPress,
}: SmartHomeHeaderProps) {
  const { width } = useWindowDimensions()
  const rowTop = headerRowTop(insetTop)
  const fullHeight = headerFullHeight(insetTop)
  const dir = I18nManager.isRTL ? -1 : 1
  const open = searchBarOpenRect(width, insetTop)
  const closed = searchBarClosedRect(width, insetTop, 1)

  const p = useDerivedValue(() => headerProgress(motionY.value))
  const fold = useDerivedValue(() => foldProgress(motionY.value, gridHeight.value))
  const bar = useDerivedValue(() => searchBarRect(width, insetTop, p.value.bar, p.value.chat))

  // The backdrop is laid out at the open height and slides up to the live one.
  const backdropStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: revealTop(fullHeight, headerLiveHeight(insetTop, p.value.bar, tabsOpen(fold.value))) },
    ],
  }))

  const titleStyle = useAnimatedStyle(() => ({
    opacity: 1 - p.value.title,
    transform: [{ translateY: -22 * p.value.title }],
  }))

  // The chat button slides into the bell's place as it shrinks and fades.
  // Only its icon fades: the glass goes away whole (see ShowableGlass).
  const chatStyle = useAnimatedStyle(() => {
    const pc = p.value.chat
    return { transform: [{ translateX: dir * (BTN + GAP) * pc }, { scale: 1 - 0.45 * pc }] }
  })
  const chatIconStyle = useAnimatedStyle(() => ({ opacity: 1 - p.value.chat }))
  const chatShown = useWorkletFlag(() => {
    'worklet'
    return p.value.chat < 0.5
  }, true)

  // The field: a wide shape (corners 12) hands over to a pill (corners 19). Each is
  // laid out once at its own resting size and stretched to where the bar is now.
  // The glass swaps once, half way, and never fades with the scroll (see ShowableGlass).
  const pillShown = useWorkletFlag(() => {
    'worklet'
    return p.value.bar >= SKIN_SWAP
  }, false)
  const wideSkinStyle = useAnimatedStyle(() => ({ transform: rectToRect(open, bar.value, dir) }))
  const pillSkinStyle = useAnimatedStyle(() => ({ transform: rectToRect(closed, bar.value, dir) }))
  const hitStyle = useAnimatedStyle(() => ({ transform: rectToRect(open, bar.value, dir) }))
  const iconStyle = useAnimatedStyle(() => ({
    transform: [...followStart(open, bar.value, dir), { scale: lerp(1, ICON_COMPACT / ICON, p.value.bar) }],
  }))
  // Two lines of text, each set once at its own size and width: 13 on the open bar, 12 on the closed one.
  const wideTextStyle = useAnimatedStyle(() => ({
    opacity: 1 - handOver(p.value.bar, 0, WIDE_TEXT_OUT),
    transform: followStart(open, bar.value, dir),
  }))
  const shortTextStyle = useAnimatedStyle(() => ({
    opacity: handOver(p.value.bar, SHORT_TEXT_IN, 1),
    transform: followStart(closed, bar.value, dir),
  }))
  const filterStyle = useAnimatedStyle(() => ({ transform: followEnd(open, bar.value, dir) }))

  // Moved with a transform from its closed-header place, so it is never laid out again.
  const tabsRowStyle = useAnimatedStyle(() => ({
    opacity: fold.value > 0 ? 1 : 0,
    transform: [{ translateY: ROW2_H * (1 - p.value.bar) }],
  }))

  // Everything in the field is placed against the open bar's top-start corner.
  const inBar = (r: ChromeRect) => ({ start: r.start - open.start, top: r.top - open.top, width: r.width, height: r.height })
  const wideTextWidth = open.width - 2 * BAR_PAD - ICON - FILTER - 2 * ICON_GAP
  const shortTextWidth = closed.width - 2 * BAR_PAD - ICON_COMPACT - FILTER - 2 * ICON_GAP

  return (
    <View style={[s.shell, { height: fullHeight }]} testID="smart-home-header" pointerEvents="box-none">
      <ChromeBackdrop testID="smart-home-header-backdrop" height={fullHeight} style={backdropStyle} />

      <View style={[s.row1, { marginTop: rowTop }]} pointerEvents="box-none">
        <AuthLogoDisc variant="logo" size={BTN} imageSize={31} accessibilityLabel="سوق ون" testID="smart-home-logo" />
        <View style={s.center} pointerEvents="none">
          <Animated.View style={[s.titleCol, titleStyle]}>
            <Text style={s.title} numberOfLines={1}>
              ســوق ون
            </Text>
            <View style={s.subRow}>
              <Text style={s.hello} numberOfLines={1}>
                {`أهلاً بك، ${userName || 'ضيف'}`}
              </Text>
              <View style={[s.loc, s.locEmpty]} testID="smart-home-location-pill">
                <Ionicons name="location-outline" size={10} color={Colors.primaryStrong} />
                <Text style={s.locText}>حدد موقعك</Text>
                <Ionicons name="chevron-down" size={10} color={Colors.primaryStrong} />
              </View>
            </View>
          </Animated.View>
        </View>
        <View style={s.endGroup}>
          <Animated.View style={[s.chatWrap, chatStyle]}>
            <CircleButton
              testID="smart-home-chat-btn"
              label="المحادثات"
              icon="chatbubble-ellipses-outline"
              glassShown={chatShown}
              iconStyle={chatIconStyle}
              onPress={onChatPress}
            />
          </Animated.View>
          <View>
            <CircleButton
              testID="smart-home-bell-btn"
              label={unreadCount > 0 ? `الإشعارات، ${unreadCount} غير مقروءة` : 'الإشعارات'}
              icon="notifications-outline"
              onPress={onBellPress}
            />
            <NotificationBellBadge count={unreadCount} testID="smart-home-bell-badge" />
          </View>
        </View>
      </View>

      <View style={[s.bar, { start: open.start, top: open.top, width: open.width, height: open.height }]} pointerEvents="box-none">
        <ShowableGlass
          testID="smart-home-search-field"
          shown={!pillShown}
          radius={BAR_RADIUS}
          backing={SearchBarSurface.backingColor}
          washColor={SearchBarSurface.washColor}
          style={wideSkinStyle}
        />
        <Animated.View pointerEvents="none" style={[s.abs, inBar(closed), pillSkinStyle]}>
          <ShowableGlass
            testID="smart-home-search-pill"
            shown={pillShown}
            radius={BAR_RADIUS_COMPACT}
            backing={SearchBarSurface.backingColor}
            washColor={SearchBarSurface.washColor}
          />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[s.abs, s.iconBox, { start: BAR_PAD, top: (BAR_H - ICON) / 2 }, iconStyle]}>
          <Ionicons name="search" size={ICON} color={Colors.primary} style={s.searchIcon} />
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[s.abs, s.textBox, { start: BAR_PAD + ICON + ICON_GAP, top: 0, width: wideTextWidth, height: BAR_H }, wideTextStyle]}
        >
          <Text style={[s.placeholder, s.placeholderWide]} numberOfLines={1}>
            {SEARCH_PLACEHOLDER}
          </Text>
        </Animated.View>
        {/* Same words as the wide line, faded in when the bar closes: screen readers read the wide one only. */}
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            s.abs,
            s.textBox,
            { ...inBar(closed), width: shortTextWidth },
            { start: closed.start - open.start + BAR_PAD + ICON_COMPACT + ICON_GAP },
            shortTextStyle,
          ]}
        >
          <Text style={[s.placeholder, s.placeholderShort]} numberOfLines={1}>
            {SEARCH_PLACEHOLDER}
          </Text>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[s.abs, s.filter, { start: open.width - BAR_PAD - FILTER, top: (BAR_H - FILTER) / 2 }, filterStyle]}
          testID="smart-home-search-filter"
        >
          <ShowableGlass
            shown={!pillShown}
            radius={FILTER_RADIUS}
            backing={SearchBarSurface.backingColor}
            washColor={SearchBarSurface.washColor}
          />
          <ShowableGlass
            shown={pillShown}
            radius={FILTER_RADIUS_COMPACT}
            backing={SearchBarSurface.backingColor}
            washColor={SearchBarSurface.washColor}
          />
          <Ionicons name="options-outline" size={16} color={Colors.primary} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, hitStyle]} pointerEvents="box-none">
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onSearchPress}
            accessibilityRole="search"
            accessibilityLabel="ابحث في سوق ون"
            testID="smart-home-search"
          />
        </Animated.View>
      </View>

      <Animated.View style={[s.tabsRow, { top: rowTop + ROW_H }, tabsRowStyle]} pointerEvents="box-none">
        <HeaderTabs fold={fold} onOpen={onCategoryPress} />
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

function CircleButton({
  testID,
  label,
  icon,
  glassShown = true,
  iconStyle,
  onPress,
}: {
  testID: string
  label: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  glassShown?: boolean
  iconStyle?: AnimatedViewStyle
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
      <ShowableGlass
        shown={glassShown}
        radius={TopBarTokens.buttonRadius}
        backing={TopBarTokens.iceGlass}
        washColor={TopBarTokens.iceGlass}
      />
      <Animated.View style={iconStyle}>
        <Ionicons name={icon} size={19} color={Colors.primary} />
      </Animated.View>
    </Pressable>
  )
}

/** Header tabs (prototype "sq-tabs"): the grid's entries, each opening its section's page. */
function HeaderTabs({
  fold,
  onOpen,
}: {
  fold: SharedValue<number>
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
          <HeaderTab key={c.id} category={c} index={i} fold={fold} onOpen={onOpen} />
        ))}
      </View>
    </ScrollView>
  )
}

function HeaderTab({
  category,
  index,
  fold,
  onOpen,
}: {
  category: HomeCategoryItem
  index: number
  fold: SharedValue<number>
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

  const color = category.isAction ? Colors.primary : Colors.text
  return (
    <Animated.View style={style} pointerEvents={live ? 'auto' : 'none'}>
      <Pressable
        onPress={() => onOpen(category)}
        style={[s.tab, category.isAction && s.tabAction]}
        accessibilityRole="button"
        accessibilityLabel={category.label}
        testID={`smart-home-tab-${category.id}`}
      >
        <MaterialCommunityIcons name={category.icon} size={15} color={Colors.primary} />
        <Text style={[s.tabText, { color }, category.isAction && s.tabTextAction]}>{category.label}</Text>
      </Pressable>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  shell: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 50,
  },
  row1: { flexDirection: 'row', alignItems: 'center', height: ROW_H, paddingHorizontal: PAD, gap: GAP },
  center: { flex: 1, height: BAR_H_COMPACT, overflow: 'hidden' },
  titleCol: { ...StyleSheet.absoluteFill, justifyContent: 'center', paddingHorizontal: 2 },
  title: {
    fontFamily: TopBarTokens.titleFontFamily,
    fontSize: TopBarTokens.titleFontSize,
    lineHeight: TopBarTokens.titleLineHeight,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  hello: {
    flexShrink: 1,
    fontFamily: TopBarTokens.subTitleFontFamily,
    fontSize: TopBarTokens.subTitleFontSize,
    lineHeight: TopBarTokens.subTitleLineHeight,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  loc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 16,
    paddingStart: 6,
    paddingEnd: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BRAND_BORDER,
    backgroundColor: Colors.paleMint,
    flexShrink: 0,
  },
  locEmpty: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  locText: { fontFamily: 'Almarai_700Bold', fontSize: 10, lineHeight: 14, color: Colors.primaryStrong },
  endGroup: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  chatWrap: { width: BTN, height: BTN, overflow: 'visible' },
  circle: {
    width: BTN,
    height: BTN,
    borderRadius: BTN / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...TopBarTokens.buttonShadow,
  },
  pressed: { transform: [{ scale: 0.94 }] },
  bar: { position: 'absolute' },
  abs: { position: 'absolute' },
  iconBox: { width: ICON, height: ICON, alignItems: 'center', justifyContent: 'center' },
  searchIcon: { opacity: 0.8 },
  textBox: { justifyContent: 'center' },
  placeholder: {
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  placeholderWide: { fontFamily: 'Almarai_400Regular', fontSize: 13, lineHeight: 18 },
  placeholderShort: { fontFamily: 'Almarai_400Regular', fontSize: 12, lineHeight: 16 },
  filter: {
    width: FILTER,
    height: FILTER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: { position: 'absolute', start: 0, end: 0, height: HEADER_TABS_H },
  tabsContent: { paddingTop: 2, paddingBottom: 8, paddingHorizontal: 12 },
  tabsInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tab: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingStart: 10,
    paddingEnd: 11,
    borderRadius: 15,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabAction: { borderColor: Colors.primarySoft25 },
  tabText: { fontFamily: 'Almarai_700Bold', fontSize: 11, lineHeight: 15 },
  tabTextAction: { fontFamily: 'Almarai_800ExtraBold' },
})
