import React, { useState, useEffect } from 'react'
import {
  Platform,
  View,
  StyleSheet,
  Pressable,
  Keyboard,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native'
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated'
import { useOptionalNavVisibility } from '../../context/NavVisibilityContext'
import { useBottomBarLayoutStore } from '../../store/bottomBarLayoutStore'
import {
  BottomBarTokens,
  getCollapsedCircleAnchorKey,
  computeBottomBarGeometry,
} from '../../constants/bottomBarTokens'
import { useAppReducedMotion } from '../../utils/listing-detail/useAppReducedMotion'
import { SearchBarSurface } from '../../constants/topBarTokens'
import { BrandFill, MARBLE_WAVES } from '../ui/BrandFill'
import { GlassSurface, useGlassSupport, type GlassSupport } from './glassSupport'
import { BottomBarIcon } from './BottomBarTab'
import { PressHaptics } from '../../utils/pressHaptics'

/**
 * Hook to detect if the software keyboard is currently visible.
 * Used by GlassBottomBarShell to hide the bottom bar completely while typing.
 */
export function useBottomBarKeyboardHide(): boolean {
  const [isKeyboardVisible, setKeyboardVisible] = useState(false)

  useEffect(() => {
    const onShow = () => setKeyboardVisible(true)
    const onHide = () => setKeyboardVisible(false)

    const sub1 = Keyboard.addListener('keyboardDidShow', onShow)
    const sub2 = Keyboard.addListener('keyboardWillShow', onShow)
    const sub3 = Keyboard.addListener('keyboardDidHide', onHide)
    const sub4 = Keyboard.addListener('keyboardWillHide', onHide)

    return () => {
      sub1.remove()
      sub2.remove()
      sub3.remove()
      sub4.remove()
    }
  }, [])

  return isKeyboardVisible
}

export interface GlassBottomBarShellProps {
  children?: React.ReactNode
  collapsedIcon?: React.ReactNode
  badge?: React.ReactNode
  onExpand?: () => void
  reducedMotion?: boolean
  bottomPad?: number
  testID?: string
  /** When false, the bar remains statically expanded and never collapses with scroll. Defaults to true. */
  scrollAware?: boolean
  support?: GlassSupport
}

/**
 * GlassBottomBarShell
 * Unified glassmorphic bottom navigation container with morphing collapse behavior.
 *
 * Driven by `navHidden` (0 = expanded, 1 = collapsed) from `NavVisibilityContext`.
 * - Expanded: full-width glass pill displaying children.
 * - Collapsing: labels fade out first (~60ms / progress 0..0.2), then width morphs.
 * - Drawn in the header search bar's surface (prototype Dec 14): a solid backing under the glass.
 * - Collapsed: 56x56 marble glass circle anchored at physical bottom-left showing collapsedIcon (white).
 * - Tapping collapsed circle calls `onExpand` or smoothly resets `navHidden.value` to 0.
 * - Hides completely while the software keyboard is visible.
 * - Conforms to Apple HIG (>= 44pt touch target) and full accessibility semantics.
 */
export function GlassBottomBarShell({
  children,
  collapsedIcon,
  badge,
  onExpand,
  reducedMotion: reducedMotionProp,
  bottomPad = BottomBarTokens.marginHorizontal,
  testID = 'glass-bottom-bar-shell',
  scrollAware = true,
  support,
}: GlassBottomBarShellProps) {
  const isKeyboardVisible = useBottomBarKeyboardHide()
  const setMeasuredBottomBarTop = useBottomBarLayoutStore((s) => s.setMeasuredBottomBarTop)
  const [measuredHeight, setMeasuredHeight] = useState(0)

  useEffect(() => {
    if (isKeyboardVisible) {
      setMeasuredBottomBarTop(0)
      return
    }
    if (measuredHeight > 0) {
      setMeasuredBottomBarTop(bottomPad + measuredHeight)
    }
  }, [isKeyboardVisible, measuredHeight, bottomPad, setMeasuredBottomBarTop])

  useEffect(() => {
    return () => {
      setMeasuredBottomBarTop(0)
    }
  }, [setMeasuredBottomBarTop])
  const systemReducedMotion = useAppReducedMotion()
  const isReducedMotion = reducedMotionProp ?? systemReducedMotion
  const hookGlass = useGlassSupport(!support)
  const glass = support ?? hookGlass

  const windowDimensions = useWindowDimensions()
  const windowWidth = windowDimensions?.width > 0 ? windowDimensions.width : 390

  const navCtx = useOptionalNavVisibility()
  const navHidden = scrollAware ? (navCtx?.navHidden ?? null) : null

  // Layout calculations
  const expandedWidth = Math.min(
    windowWidth - 2 * BottomBarTokens.marginHorizontal,
    BottomBarTokens.maxWidth
  )
  const isTablet = windowWidth > BottomBarTokens.maxWidth + 2 * BottomBarTokens.marginHorizontal
  const expandedOffset = isTablet
    ? (windowWidth - expandedWidth) / 2
    : BottomBarTokens.marginHorizontal
  const collapsedOffset = BottomBarTokens.marginHorizontal

  // The bar's height when it rests open and when it rests collapsed.
  const restHeights = {
    open: computeBottomBarGeometry(0, windowWidth, isReducedMotion).height,
    collapsed: computeBottomBarGeometry(1, windowWidth, isReducedMotion).height,
  }

  // Anchor key: In RTL mode, 'right' mirrors to physical left; in LTR, 'left' is physical left
  const anchorKey = getCollapsedCircleAnchorKey()

  const handleExpand = () => {
    if (onExpand) {
      onExpand()
    } else if (navHidden) {
      if (isReducedMotion) {
        navHidden.value = 0
      } else {
        navHidden.value = withSpring(0, BottomBarTokens.animation.springConfig)
      }
    }
  }

  // ── Animated Container Style ──
  // Calls computeBottomBarGeometry directly (Single Source of Truth)
  const animatedContainerStyle = useAnimatedStyle(() => {
    if (!navHidden) {
      return {
        width: expandedWidth,
        height: BottomBarTokens.expandedHeight,
        borderRadius: BottomBarTokens.expandedRadius,
        [anchorKey]: expandedOffset,
      }
    }

    const geo = computeBottomBarGeometry(navHidden.value, windowWidth, isReducedMotion)
    const clampedProgress = Math.max(0, Math.min(1, navHidden.value))
    const offset = isReducedMotion
      ? (geo.isCollapsed ? collapsedOffset : expandedOffset)
      : expandedOffset + (collapsedOffset - expandedOffset) * clampedProgress

    return {
      width: geo.width,
      height: geo.height,
      borderRadius: geo.borderRadius,
      [anchorKey]: offset,
    }
  })

  // ── Animated Background Style ──
  const animatedBackgroundStyle = useAnimatedStyle((): ViewStyle => {
    if (!navHidden) {
      return { borderRadius: BottomBarTokens.expandedRadius }
    }
    const geo = computeBottomBarGeometry(navHidden.value, windowWidth, isReducedMotion)
    return { borderRadius: geo.borderRadius }
  })

  // ── Animated Content Style (labels and tabs fade out first) ──
  const animatedContentStyle = useAnimatedStyle(() => {
    if (!navHidden) {
      return { opacity: 1, transform: [{ scale: 1 }] }
    }
    const geo = computeBottomBarGeometry(navHidden.value, windowWidth, isReducedMotion)
    return {
      opacity: geo.labelOpacity,
      transform: [{ scale: geo.contentScale }],
    }
  })

  // ── Animated Collapsed Icon Button Style (fades in at the end) ──
  const animatedCollapsedStyle = useAnimatedStyle(() => {
    if (!navHidden) {
      return { opacity: 0, transform: [{ scale: 0 }] }
    }
    const geo = computeBottomBarGeometry(navHidden.value, windowWidth, isReducedMotion)
    return {
      opacity: geo.collapsedIconOpacity,
      transform: [{ scale: geo.collapsedIconScale }],
    }
  })

  // If software keyboard is active, hide shell completely
  if (isKeyboardVisible) {
    return null
  }

  return (
    <Animated.View
      testID={testID}
      style={[s.container, { bottom: bottomPad }, animatedContainerStyle]}
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height
        // Only the bar's resting heights (open or collapsed) are kept. While it morphs, its
        // height changes every frame, and keeping each one redrew this bar and the toasts
        // above it on every frame of the morph.
        if (h > 0 && (Math.abs(h - restHeights.open) < 0.5 || Math.abs(h - restHeights.collapsed) < 0.5)) {
          setMeasuredHeight(h)
        }
      }}
    >
      {/* ── Glass Background (liquid or blur), never faded ── */}
      <Animated.View
        testID={`${testID}-backing`}
        pointerEvents="none"
        style={[s.backing, animatedBackgroundStyle]}
      />
      <GlassSurface
        testID={testID}
        radiusStyle={animatedBackgroundStyle}
        washColor={SearchBarSurface.washColor}
        support={glass}
      />

      {/* ── Expanded Content Layer ── */}
      <Animated.View
        testID={`${testID}-content`}
        style={[s.contentLayer, animatedContentStyle]}
        pointerEvents={navHidden ? 'box-none' : 'auto'}
      >
        {children}
      </Animated.View>

      {/* ── Collapsed Circle Button Layer ── */}
      <Animated.View
        testID={`${testID}-collapsed-wrap`}
        style={[s.collapsedLayer, animatedCollapsedStyle]}
        pointerEvents="box-none"
      >
        <Pressable
          testID="bottom-bar-collapsed-button"
          accessibilityRole={BottomBarTokens.accessibility.collapsedRole}
          accessibilityLabel={BottomBarTokens.accessibility.collapsedLabelArabic}
          onPress={handleExpand}
          onPressIn={PressHaptics.button}
          style={s.collapsedTouchTarget}
          android_ripple={{ color: BottomBarTokens.rippleColor, borderless: true, radius: 28 }}
        >
          <BrandFill
            width={BottomBarTokens.collapsedSize}
            height={BottomBarTokens.collapsedSize}
            radius={BottomBarTokens.collapsedSize / 2}
            waves={MARBLE_WAVES}
            tone="marble"
            edge="glass"
            style={s.collapsedFill}
            testID="bottom-bar-collapsed-marble"
          />
          {collapsedIcon ?? (
            <BottomBarIcon name="apps-outline" size={BottomBarTokens.collapsedIconSize} onMarble />
          )}
          {badge ? <View style={s.badgeContainer}>{badge}</View> : null}
        </Pressable>
      </Animated.View>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 100,
    // Android keeps its elevation on the bar's outer view, as before.
    ...Platform.select({ android: BottomBarTokens.shadow }),
  },
  backing: {
    ...StyleSheet.absoluteFill,
    backgroundColor: SearchBarSurface.backingColor,
    // iOS: the shadow sits on the solid backing, which has the bar's rounded shape, so it is drawn
    // from that shape while the bar resizes on scroll instead of from the pixels of a see-through view.
    ...Platform.select({ ios: BottomBarTokens.shadow }),
  },
  contentLayer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
  },
  collapsedLayer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  collapsedTouchTarget: {
    width: BottomBarTokens.collapsedSize,
    height: BottomBarTokens.collapsedSize,
    minWidth: BottomBarTokens.minTouchTarget,
    minHeight: BottomBarTokens.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  collapsedFill: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  badgeContainer: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
})
