import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { CardSystem } from '../../../../constants/cardSystem'
import { BrandHeaderTokens } from '../../../../constants/topBarTokens'
import type { GlassSupport } from '../../../../components/navigation/glassSupport'
import { GlassFace } from '../../../../components/navigation/GlassFace'
import { BrandHeader, BrandHeaderLayout, headerRowTop, useWorkletFlag } from '../../../../components/navigation/BrandHeader'
import { HOME_CATEGORIES, type HomeCategoryItem } from '../../../../constants/homeCategories'
import {
  HEADER_TABS_H,
  easeBack,
  easeInOut,
  foldProgress,
  headerProgress,
  tabFold,
  tabsOpen,
} from '../../utils/homeHeaderMotion'
import { PressHaptics } from '../../../../utils/pressHaptics'

const { button: BTN, gap: GAP, padding: PAD, rowHeight: ROW_H, searchRowHeight: ROW2_H } = BrandHeaderLayout
const LOGO_IMG = 31
const TAB_H = 30
const LOC_H = 16
const SEARCH_PLACEHOLDER = 'عن ماذا تبحث اليوم؟ (سيارات، معدات، قطع غيار...)'
const FONT_SCALE = CardSystem.maxFontScale
/** The pill is 16 high; a finger needs more room (Apple: 44). */
const LOC_HIT_SLOP = { top: 14, bottom: 14, left: 6, right: 6 }
const LOGO_ASSET = require('../../../../../assets/images/auth-logo-ring.png')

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
 * The home's brand header: the shared BrandHeader with the logo, the greeting
 * and its place pill, and the section tabs that open under it once the page
 * grid has folded away.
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
  const rowTop = headerRowTop(insetTop)
  const p = useDerivedValue(() => headerProgress(motionY.value))
  const fold = useDerivedValue(() => foldProgress(motionY.value, gridHeight.value))
  const tabsHeight = useDerivedValue(() => HEADER_TABS_H * tabsOpen(fold.value))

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
    <BrandHeader
      testID="smart-home"
      motionY={motionY}
      insetTop={insetTop}
      glassSupport={glassSupport}
      leading={
        <View style={s.logo} accessible accessibilityRole="image" accessibilityLabel="سوق ون" testID="smart-home-logo">
          <GlassFace support={glassSupport} radius={BTN / 2} borderWidth={BrandHeaderTokens.logoBorderWidth} testID="smart-home-logo-face" />
          <Image source={LOGO_ASSET} style={s.logoImg} contentFit="contain" />
        </View>
      }
      title="ســوق ون"
      subtitle={`أهلاً بك، ${userName || 'ضيف'}`}
      subtitleAccessory={
        <LocationPill motionY={motionY} label={locationLabel} glassSupport={glassSupport} onPress={onLocationPress} />
      }
      searchPlaceholder={SEARCH_PLACEHOLDER}
      searchLabel="ابحث في سوق ون"
      onSearchPress={onSearchPress}
      unreadCount={unreadCount}
      onChatPress={onChatPress}
      onBellPress={onBellPress}
      extraRowHeight={tabsHeight}
    >
      <Animated.View style={[s.tabsRow, { top: rowTop + ROW_H }, tabsRowStyle]} pointerEvents="box-none">
        <Animated.View style={tabsInnerStyle} pointerEvents="box-none">
          <HeaderTabs fold={fold} glassSupport={glassSupport} onOpen={onCategoryPress} />
        </Animated.View>
      </Animated.View>
    </BrandHeader>
  )
})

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
      onPressIn={PressHaptics.button}
      disabled={!live}
      hitSlop={LOC_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={`موقعك: ${label}، اضغط للتغيير`}
      testID="smart-home-location-pill"
    >
      <GlassFace support={glassSupport} radius={LOC_H / 2} testID="smart-home-location-face" />
      <Ionicons name="location-outline" size={10} color={Colors.primaryStrong} />
      <Text style={s.locText} numberOfLines={1} maxFontSizeMultiplier={FONT_SCALE}>
        {label}
      </Text>
      <Ionicons name="chevron-down" size={10} color={Colors.primaryStrong} />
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
        onPressIn={PressHaptics.tab}
        style={s.tab}
        accessibilityRole="button"
        accessibilityLabel={category.label}
        testID={`smart-home-tab-${category.id}`}
      >
        <GlassFace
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

const s = StyleSheet.create({
  logo: { width: BTN, height: BTN, alignItems: 'center', justifyContent: 'center' },
  logoImg: { width: LOGO_IMG, height: LOGO_IMG },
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
