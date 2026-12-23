import React, { memo, useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import { useFocusEffect, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../constants/colors'
import { createShadow } from '../../constants/shadows'
import { WHITE_BAR, whiteBarGap, whiteBarSpace } from '../../constants/whiteBar'
import { useNavVisibility } from '../../context/NavVisibilityContext'
import { useChatTabUnreadCount } from '../../hooks/useChat'
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible'
import { loginRoute } from '../../navigation/listingRoutes'
import { useAuthStore } from '../../store/authStore'
import { WhiteBarAddButton, WhiteBarTab } from './WhiteBarTab'

/** Each tab goes by the name of the main page it opens. */
export type WhiteBarTabId = 'index' | 'search' | 'chat' | 'profile'

const HOME_SIDE = [
  { id: 'index', label: 'الرئيسية', icon: 'home', restIcon: 'home-outline' },
  { id: 'search', label: 'البحث', icon: 'search', restIcon: 'search-outline' },
] as const
const ACCOUNT_SIDE = [
  { id: 'chat', label: 'رسائل', icon: 'chatbubble', restIcon: 'chatbubble-outline' },
  { id: 'profile', label: 'حسابي', icon: 'person', restIcon: 'person-outline' },
] as const

const SLIDE = { duration: 280, easing: Easing.bezier(0.22, 1, 0.36, 1) }
/** From the screen's edge up to here the page behind is fully covered. */
const SOLID_WHITE = 62
const WHITE_FADE = [Colors.white, Colors.white, Colors.barFadeEnd] as const
/** The home's page has a colour of its own. */
const HOME_FADE = [Colors.homePage, Colors.homePage, Colors.homePageClear] as const

interface WhiteBottomBarProps {
  /** The open main page. Left out on a section's pages: a section is none of the four. */
  activeTab?: string
  onTabPress: (tab: WhiteBarTabId) => void
  onAddPress: () => void
}

/** Slides the bar `away` below the screen's edge and back, as the scroll asks. */
function useSlideWithScroll(away: number, activeTab?: string) {
  const { barHidden } = useNavVisibility()

  // The scroll that hid the bar belongs to another page or tab: this one starts with it showing.
  useFocusEffect(
    useCallback(() => {
      barHidden.value = false
    }, [activeTab, barHidden])
  )

  return useAnimatedStyle(() => ({ transform: [{ translateY: withTiming(barHidden.value ? away : 0, SLIDE) }] }))
}

/** The white bar at the bottom of the main tabs and of every section. A visitor has no add button. */
export const WhiteBottomBar = memo(function WhiteBottomBar({ activeTab, onTabPress, onAddPress }: WhiteBottomBarProps) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
  const unread = useChatTabUnreadCount(isLoggedIn)
  const isKeyboardVisible = useKeyboardVisible()
  const gap = whiteBarGap(insets.bottom)
  const space = whiteBarSpace(insets.bottom)
  const slide = useSlideWithScroll(gap + WHITE_BAR.height + WHITE_BAR.addRise, activeTab)

  if (isKeyboardVisible) return null

  const openTab = (tab: WhiteBarTabId) => {
    if (!isLoggedIn && (tab === 'chat' || tab === 'profile')) router.push(loginRoute())
    else onTabPress(tab)
  }
  const renderTab = (tab: (typeof HOME_SIDE | typeof ACCOUNT_SIDE)[number]) => (
    <WhiteBarTab
      key={tab.id}
      {...tab}
      selected={tab.id === activeTab}
      unread={tab.id === 'chat' ? unread : 0}
      onPress={() => openTab(tab.id)}
    />
  )

  return (
    <Animated.View testID="white-bottom-bar" pointerEvents="box-none" style={[s.dock, { height: space, paddingBottom: gap }, slide]}>
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        colors={activeTab === 'index' ? HOME_FADE : WHITE_FADE}
        locations={[0, (gap - WHITE_BAR.gap + SOLID_WHITE) / space, 1]}
        start={{ x: 0, y: 1 }}
        end={{ x: 0, y: 0 }}
      />
      <View style={s.bar} accessibilityRole="tablist">
        {HOME_SIDE.map(renderTab)}
        {isLoggedIn ? <WhiteBarAddButton onPress={onAddPress} /> : null}
        {ACCOUNT_SIDE.map(renderTab)}
      </View>
    </Animated.View>
  )
})

const s = StyleSheet.create({
  dock: {
    position: 'absolute',
    bottom: 0,
    start: 0,
    end: 0,
    zIndex: 100,
    paddingTop: WHITE_BAR.fade,
    paddingHorizontal: WHITE_BAR.side,
  },
  bar: {
    flexDirection: 'row',
    alignSelf: 'center',
    width: '100%',
    maxWidth: WHITE_BAR.maxWidth,
    height: WHITE_BAR.height,
    paddingHorizontal: 8,
    borderRadius: WHITE_BAR.radius,
    borderWidth: 1,
    borderColor: Colors.barEdge,
    backgroundColor: Colors.white,
    ...createShadow({ color: Colors.barShadow, offsetY: 6, opacity: 0.1, radius: 12, elevation: 6 }),
  },
})
