import React, { useCallback, useState } from 'react'
import { I18nManager, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg'
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { TopBarTokens } from '../../../../constants/topBarTokens'
import { AuthLogoDisc } from '../../../../components/auth/AuthLogoDisc'
import { GlassSurface, type GlassSupport } from '../../../../components/navigation/glassSupport'
import { NotificationBellBadge } from '../../../../components/ui/NotificationBellBadge'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { SMART_HOME_CATEGORIES, activeCategoryId, type SmartHomeCategory } from '../../utils/homeCategories'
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
const SOFT_BORDER = Colors.borderSoft80
const TAB_SPRING = { damping: 14, stiffness: 180, mass: 0.7 } as const

/** Top of the first row: the safe area, or 12 on a phone without one, plus 6. */
export function headerRowTop(insetTop: number): number {
  return (insetTop > 0 ? insetTop : 12) + 6
}

/** Full height of the open header; the list starts 12 below it. */
export function headerFullHeight(insetTop: number): number {
  return headerRowTop(insetTop) + ROW_H + ROW2_H
}

export interface SmartHomeHeaderProps {
  /** Scroll as the header follows it (springy, or raw with reduced motion). */
  motionY: SharedValue<number>
  gridHeight: SharedValue<number>
  insetTop: number
  section: HomeFeedSection
  userName: string | null
  unreadCount: number
  glassSupport: GlassSupport
  onCategoryPress: (category: SmartHomeCategory) => void
  onSearchPress: () => void
  onChatPress: () => void
  onBellPress: () => void
}

/**
 * Smart home header (plan 6.6, prototype "sq-header"): logo, title and the
 * location pill, chat and bell in the first row; one search bar that starts in
 * the second row and rises into the title's place as the page scrolls; and the
 * category tabs that open under it once the page grid has folded away.
 */
export function SmartHomeHeader({
  motionY,
  gridHeight,
  insetTop,
  section,
  userName,
  unreadCount,
  glassSupport,
  onCategoryPress,
  onSearchPress,
  onChatPress,
  onBellPress,
}: SmartHomeHeaderProps) {
  const { width } = useWindowDimensions()
  const rowTop = headerRowTop(insetTop)

  const p = useDerivedValue(() => headerProgress(motionY.value))
  const fold = useDerivedValue(() => foldProgress(motionY.value, gridHeight.value))

  const shellStyle = useAnimatedStyle(() => {
    const pm = p.value.bar
    return {
      height: rowTop + ROW_H + ROW2_H * (1 - pm) + HEADER_TABS_H * tabsOpen(fold.value),
      shadowOffset: { width: 0, height: 2 + 4 * pm },
      shadowRadius: 8 + 14 * pm,
      shadowOpacity: 0.05 + 0.06 * pm,
    }
  })

  const titleStyle = useAnimatedStyle(() => ({
    opacity: 1 - p.value.title,
    transform: [{ translateY: -22 * p.value.title }],
  }))

  const chatStyle = useAnimatedStyle(() => {
    const pc = p.value.chat
    return {
      width: BTN * (1 - pc),
      opacity: 1 - pc,
      marginEnd: -GAP * pc,
      transform: [{ scale: 1 - 0.45 * pc }],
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
  const barIconStyle = useAnimatedStyle(() => ({ transform: [{ scale: lerp(1, 16 / 18, p.value.bar) }] }))
  const barTextStyle = useAnimatedStyle(() => ({ fontFamily: 'Almarai_400Regular', fontSize: lerp(13, 12, p.value.bar) }))
  const filterStyle = useAnimatedStyle(() => ({ borderRadius: lerp(8, 14, p.value.bar) }))

  const tabsRowStyle = useAnimatedStyle(() => ({
    top: rowTop + ROW_H + ROW2_H * (1 - p.value.bar),
    opacity: fold.value > 0 ? 1 : 0,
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
            <Animated.Text style={[s.placeholder, barTextStyle]} numberOfLines={1}>
              {SEARCH_PLACEHOLDER}
            </Animated.Text>
            <Animated.View style={[s.filter, filterStyle]}>
              <Ionicons name="options-outline" size={16} color={Colors.primary} />
            </Animated.View>
          </Pressable>
        </Animated.View>

        <Animated.View style={[s.tabsRow, tabsRowStyle]} pointerEvents="box-none">
          <HeaderTabs fold={fold} section={section} onPress={onCategoryPress} />
        </Animated.View>
      </View>
    </Animated.View>
  )
}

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

interface TabLayout {
  x: number
  w: number
}

/** Header tabs (prototype "sq-tabs") with one sliding indicator behind the open one. */
function HeaderTabs({
  fold,
  section,
  onPress,
}: {
  fold: SharedValue<number>
  section: HomeFeedSection
  onPress: (category: SmartHomeCategory) => void
}) {
  const activeId = activeCategoryId(section)
  const activeIndex = SMART_HOME_CATEGORIES.findIndex((c) => c.id === activeId)
  const [layouts, setLayouts] = useState<Record<number, TabLayout>>({})
  const [rowW, setRowW] = useState(0)

  const onTabLayout = useCallback((i: number, e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout
    setLayouts((prev) => (prev[i]?.x === x && prev[i]?.w === width ? prev : { ...prev, [i]: { x, w: width } }))
  }, [])

  const target = activeIndex >= 0 ? layouts[activeIndex] : undefined
  // onLayout x is physical; the indicator is pinned to the start edge, so in RTL
  // it moves by the distance from the right edge.
  const indX = target ? (I18nManager.isRTL ? -(rowW - target.x - target.w) : target.x) : 0
  const indW = target?.w ?? 0
  const placed = useSharedValue(false)
  const x = useSharedValue(indX)
  const w = useSharedValue(indW)
  React.useEffect(() => {
    if (!target || rowW <= 0) return
    if (!placed.value) {
      x.value = indX
      w.value = indW
      placed.value = true
    } else {
      x.value = withSpring(indX, TAB_SPRING)
      w.value = withSpring(indW, TAB_SPRING)
    }
  }, [indX, indW, target, rowW, placed, x, w])

  const indStyle = useAnimatedStyle(() => {
    const k = activeIndex >= 0 ? tabFold(fold.value, activeIndex) : 0
    return {
      width: w.value,
      opacity: target ? easeInOut(k) : 0,
      transform: [{ translateX: x.value }, { scale: 0.78 + 0.22 * easeBack(k) }],
    }
  })

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.tabsContent}
      testID="smart-home-header-tabs"
    >
      <View style={s.tabsInner} onLayout={(e) => setRowW(e.nativeEvent.layout.width)}>
        <Animated.View style={[s.tabInd, indStyle]} pointerEvents="none" testID="smart-home-tab-indicator" />
        {SMART_HOME_CATEGORIES.map((c, i) => (
          <HeaderTab
            key={c.id}
            category={c}
            index={i}
            active={c.id === activeId}
            fold={fold}
            onPress={onPress}
            onLayout={onTabLayout}
          />
        ))}
      </View>
    </ScrollView>
  )
}

function HeaderTab({
  category,
  index,
  active,
  fold,
  onPress,
  onLayout,
}: {
  category: SmartHomeCategory
  index: number
  active: boolean
  fold: SharedValue<number>
  onPress: (category: SmartHomeCategory) => void
  onLayout: (i: number, e: LayoutChangeEvent) => void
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

  const color = active ? Colors.white : category.isAction ? Colors.primary : Colors.text
  return (
    <Animated.View style={style} onLayout={(e) => onLayout(index, e)} pointerEvents={live ? 'auto' : 'none'}>
      <Pressable
        onPress={() => onPress(category)}
        style={[s.tab, category.isAction && s.tabAction, active && s.tabActive]}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={category.label}
        testID={`smart-home-tab-${category.id}`}
      >
        <MaterialCommunityIcons name={category.icon} size={15} color={active ? Colors.white : Colors.primary} />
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
    shadowColor: Colors.slateHeading,
    elevation: 3,
  },
  clip: {
    flex: 1,
    overflow: 'hidden',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.whiteAlpha82,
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
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: 22,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  hello: {
    flexShrink: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 16,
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
  chatWrap: { height: BTN, overflow: 'visible' },
  circle: {
    width: BTN,
    height: BTN,
    borderRadius: BTN / 2,
    borderWidth: 1,
    borderColor: SOFT_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    ...TopBarTokens.buttonShadow,
  },
  circleBacking: { backgroundColor: TopBarTokens.iceGlass, borderRadius: TopBarTokens.buttonRadius },
  pressed: { transform: [{ scale: 0.94 }] },
  bar: {
    position: 'absolute',
    backgroundColor: TopBarTokens.iceGlass,
    borderWidth: 1,
    borderColor: SOFT_BORDER,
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
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: { position: 'absolute', start: 0, end: 0, height: HEADER_TABS_H },
  tabsContent: { paddingTop: 2, paddingBottom: 8, paddingHorizontal: 12 },
  tabsInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tabInd: {
    position: 'absolute',
    top: 0,
    start: 0,
    height: 30,
    borderRadius: 999,
    backgroundColor: Colors.primary,
  },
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
  // The sliding indicator draws the fill, so the open tab itself is clear.
  tabActive: { backgroundColor: 'transparent', borderColor: 'transparent' },
  tabText: { fontFamily: 'Almarai_700Bold', fontSize: 11, lineHeight: 15 },
  tabTextAction: { fontFamily: 'Almarai_800ExtraBold' },
})
