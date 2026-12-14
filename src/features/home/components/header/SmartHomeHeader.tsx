import React, { useState } from 'react'
import { I18nManager, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg'
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { CardSystem } from '../../../../constants/cardSystem'
import { SearchBarSurface, TopBarTokens } from '../../../../constants/topBarTokens'
import { AuthLogoDisc } from '../../../../components/auth/AuthLogoDisc'
import { GlassSurface, type GlassSupport } from '../../../../components/navigation/glassSupport'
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

/** Prototype numbers (approved Dec 12), in px. */
const ROW_H = 44
const ROW2_H = 64
const BTN = 38
const PAD = 12
const GAP = 6
const BAR_H = 44
const BAR_H_COMPACT = 38
const SEARCH_PLACEHOLDER = 'عن ماذا تبحث اليوم؟ (سيارات، معدات، قطع غيار...)'
const BRAND_BORDER = Colors.primarySoft32
const FONT_SCALE = CardSystem.maxFontScale
/** The pill is 16 high; a finger needs more room (Apple: 44). */
const LOC_HIT_SLOP = { top: 14, bottom: 14, left: 6, right: 6 }

/** Top of the first row: the safe area, or 12 on a phone without one, plus 6. */
export function headerRowTop(insetTop: number): number {
  'worklet'
  return (insetTop > 0 ? insetTop : 12) + 6
}

/** Full height of the open header; the list starts 12 below it. */
export function headerFullHeight(insetTop: number): number {
  return headerRowTop(insetTop) + ROW_H + ROW2_H
}

/**
 * The header's height at a given motion (worklet): the second row folds away as
 * the search bar rises, and the section tabs open after the fold. The list and
 * the new-ads pill read it so they sit under the header as it changes.
 */
export function headerLiveHeight(insetTop: number, barProgress: number, tabsProgress: number): number {
  'worklet'
  return headerRowTop(insetTop) + ROW_H + ROW2_H * (1 - barProgress) + HEADER_TABS_H * tabsProgress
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
  /** No place: the pill's dashed, empty look. */
  locationEmpty: boolean
  /** Opens the place chooser. */
  onLocationPress: () => void
}

/**
 * Smart home header (plan 6.6, prototype "sq-header"): logo, title and the
 * location pill, chat and bell in the first row; one search bar that starts in
 * the second row and rises into the title's place as the page scrolls; and the
 * category tabs that open under it once the page grid has folded away. Each
 * tab opens its section's page, like the grid tile it stands for.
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
  locationEmpty,
  onLocationPress,
}: SmartHomeHeaderProps) {
  const { width } = useWindowDimensions()
  const rowTop = headerRowTop(insetTop)

  const p = useDerivedValue(() => headerProgress(motionY.value))
  const fold = useDerivedValue(() => foldProgress(motionY.value, gridHeight.value))

  const shellStyle = useAnimatedStyle(() => {
    const pm = p.value.bar
    return {
      height: headerLiveHeight(insetTop, pm, tabsOpen(fold.value)),
      shadowOffset: { width: 0, height: 2 + 4 * pm },
      shadowRadius: 8 + 14 * pm,
      shadowOpacity: 0.05 + 0.06 * pm,
    }
  })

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
      borderRadius: lerp(12, h / 2, pm),
    }
  })
  // The glass layers follow the bar's corners (a native glass view is not clipped by its parent).
  const barRadiusStyle = useAnimatedStyle(() => {
    const h = lerp(BAR_H, BAR_H_COMPACT, p.value.bar)
    return { borderRadius: lerp(12, h / 2, p.value.bar) }
  })
  const barIconStyle = useAnimatedStyle(() => ({ transform: [{ scale: lerp(1, 16 / 18, p.value.bar) }] }))
  const barTextStyle = useAnimatedStyle(() => ({ fontFamily: 'Almarai_400Regular', fontSize: lerp(13, 12, p.value.bar) }))
  const filterStyle = useAnimatedStyle(() => ({ borderRadius: lerp(8, 14, p.value.bar) }))

  // Moved with a transform from its closed-header place, so it is never laid out again.
  const tabsRowStyle = useAnimatedStyle(() => ({
    opacity: fold.value > 0 ? 1 : 0,
    transform: [{ translateY: ROW2_H * (1 - p.value.bar) }],
  }))

  return (
    <Animated.View style={[s.shell, shellStyle]} testID="smart-home-header" pointerEvents="box-none">
      <View style={s.clip}>
        <GlassSurface testID="smart-home-header-glass" variant="surface" noBorder intensity={65} support={glassSupport} />
        <View style={s.tint} pointerEvents="none" />
        <View style={[StyleSheet.absoluteFill, s.hidden]} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="smartHomeGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                <Path d="M 30 0 L 0 0 0 30" fill="none" stroke={Colors.forestGreen} strokeWidth="1" strokeOpacity="0.05" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#smartHomeGrid)" />
          </Svg>
        </View>

        <View style={[s.row1, { marginTop: rowTop }]} pointerEvents="box-none">
          <AuthLogoDisc variant="logo" size={BTN} imageSize={31} accessibilityLabel="سوق ون" testID="smart-home-logo" />
          <View style={s.center} pointerEvents="box-none">
            <Animated.View style={[s.titleCol, titleStyle]} pointerEvents="box-none">
              <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
                ســوق ون
              </Text>
              <View style={s.subRow} pointerEvents="box-none">
                <Text style={s.hello} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
                  {`أهلاً بك، ${userName || 'ضيف'}`}
                </Text>
                <LocationPill motionY={motionY} label={locationLabel} empty={locationEmpty} onPress={onLocationPress} />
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
          {/* The app's search bar look (design system, as on the landing headers): ice backing under glass. */}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.iceBacking, barRadiusStyle]} />
          <GlassSurface
            testID="smart-home-search-glass"
            radiusStyle={barRadiusStyle}
            washColor={SearchBarSurface.washColor}
            support={glassSupport}
          />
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
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.iceBacking, filterStyle]} />
              <GlassSurface
                testID="smart-home-search-filter-glass"
                radiusStyle={filterStyle}
                washColor={SearchBarSurface.washColor}
                support={glassSupport}
              />
              <Ionicons name="options-outline" size={16} color={Colors.primary} />
            </Animated.View>
          </Pressable>
        </Animated.View>

        <Animated.View style={[s.tabsRow, { top: rowTop + ROW_H }, tabsRowStyle]} pointerEvents="box-none">
          <HeaderTabs fold={fold} onOpen={onCategoryPress} />
        </Animated.View>
      </View>
    </Animated.View>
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
 * The place pill beside "أهلاً بك" (prototype "sq-loc"): a real button that
 * opens the place chooser. It takes taps only while the title row is mostly
 * shown; once the search bar rises into that place, the bar takes them.
 */
const LocationPill = React.memo(function LocationPill({
  motionY,
  label,
  empty,
  onPress,
}: {
  motionY: SharedValue<number>
  label: string
  empty: boolean
  onPress: () => void
}) {
  const live = useWorkletFlag(() => {
    'worklet'
    return headerProgress(motionY.value).title < 0.5
  }, true)
  return (
    <Pressable
      style={[s.loc, empty && s.locEmpty]}
      onPress={onPress}
      disabled={!live}
      hitSlop={LOC_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={`موقعك: ${label}، اضغط للتغيير`}
      testID="smart-home-location-pill"
    >
      <Ionicons name="location-outline" size={10} color={Colors.primaryStrong} />
      <Text style={s.locText} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
        {label}
      </Text>
      <Ionicons name="chevron-down" size={10} color={Colors.primaryStrong} />
    </Pressable>
  )
})

function CircleButton({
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
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.circleBacking]} />
      <GlassSurface borderRadius={TopBarTokens.buttonRadius} washColor={TopBarTokens.iceGlass} support={glassSupport} />
      <Ionicons name={icon} size={19} color={Colors.primary} />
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
        <Text style={[s.tabText, { color }, category.isAction && s.tabTextAction]} maxFontSizeMultiplier={FONT_SCALE}>{category.label}</Text>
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
    shadowColor: Colors.slateHeading,
    elevation: 3,
  },
  clip: {
    flex: 1,
    overflow: 'hidden',
    borderBottomWidth: TopBarTokens.borderBottomWidth,
    borderBottomColor: TopBarTokens.borderBottomColor,
  },
  hidden: { overflow: 'hidden' },
  tint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: TopBarTokens.tintOverlayColor,
    opacity: TopBarTokens.tintOverlayOpacity,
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
  circleBacking: { backgroundColor: TopBarTokens.iceGlass, borderRadius: TopBarTokens.buttonRadius },
  iceBacking: { backgroundColor: SearchBarSurface.backingColor },
  pressed: { transform: [{ scale: 0.94 }] },
  bar: {
    position: 'absolute',
    overflow: 'hidden',
  },
  barPress: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  searchIcon: { opacity: 0.8 },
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
    overflow: 'hidden',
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
