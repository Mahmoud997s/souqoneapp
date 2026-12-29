/**
 * Responsive layout metrics for auth screens across iPhone portrait sizes and iPad compatibility windows
 * (D-419 Addendum B: B1, B2, B3, B6).
 *
 * Size class is derived strictly from REAL available height (windowHeight - topInset - bottomInset - topBarHeight),
 * never from hard-coded device names. Font sizes never shrink below their readable floors.
 */

import { useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Spacing } from '../../../constants/spacing'
import { FLOATING_TOP_BAR_OCCUPIED_HEIGHT } from '../../../components/navigation/FloatingGlassTopBar'

export type AuthSizeClass = 'compact' | 'regular' | 'tall'

export const AUTH_LAYOUT_THRESHOLDS = {
  /** Available height strictly below this selects `compact` (e.g. SE 375x667, 8 Plus 414x736). */
  compactMaxAvailableHeight: 665,
  /** Available height >= this selects `tall` (e.g. 14 Plus 428x926, 15/16 Pro Max 430x932..440x956). */
  tallMinAvailableHeight: 785,
  /** Maximum centered content column width on wide/iPad compatibility windows (Addendum B3). */
  contentMaxWidth: 440,
  /** Minimum available width needed to comfortably display Google + Apple buttons side by side. */
  socialRowSideBySideMinWidth: 375,
  /** Dynamic Type multiplier cap so notched labels and glass capsules remain legible without breaking. */
  maxFontSizeMultiplier: 1.3,
} as const

export interface AuthClassMetrics {
  sizeClass: AuthSizeClass
  availableHeight: number
  availableWidth: number
  contentMaxWidth: number
  horizontalPadding: number
  fieldGap: number
  sectionGap: number
  headerGap: number
  topFieldMargin: number
  /** Extra bottom padding on vertically centered auth screens for optical centering (Addendum F4). */
  opticalCenterBottomPadding: number
  logoDiscSize: number
  logoImageSize: number
  iconTileSize: number
  buttonBarPadding: number
  primaryButtonHeight: number
  secondaryButtonHeight: number
}

export const AUTH_CLASS_PRESETS: Record<
  AuthSizeClass,
  Omit<AuthClassMetrics, 'sizeClass' | 'availableHeight' | 'availableWidth' | 'contentMaxWidth'>
> = {
  compact: {
    horizontalPadding: Spacing.space4,
    fieldGap: Spacing.space3,
    sectionGap: Spacing.space3,
    headerGap: Spacing.space1,
    topFieldMargin: Spacing.space2,
    opticalCenterBottomPadding: Spacing.space4,
    logoDiscSize: 72,
    logoImageSize: 58,
    iconTileSize: 60,
    buttonBarPadding: Spacing.space1,
    primaryButtonHeight: 46,
    secondaryButtonHeight: 44,
  },
  regular: {
    horizontalPadding: Spacing.space5,
    fieldGap: Spacing.space4,
    sectionGap: Spacing.space4,
    headerGap: Spacing.space2,
    topFieldMargin: Spacing.space3,
    opticalCenterBottomPadding: 40,
    logoDiscSize: 92,
    logoImageSize: 76,
    iconTileSize: 72,
    buttonBarPadding: Spacing.space1,
    primaryButtonHeight: 46,
    secondaryButtonHeight: 44,
  },
  tall: {
    horizontalPadding: Spacing.space5,
    fieldGap: Spacing.space4,
    sectionGap: Spacing.space5,
    headerGap: Spacing.space2,
    topFieldMargin: Spacing.space4,
    opticalCenterBottomPadding: 40,
    logoDiscSize: 96,
    logoImageSize: 80,
    iconTileSize: 76,
    buttonBarPadding: Spacing.space1,
    primaryButtonHeight: 46,
    secondaryButtonHeight: 44,
  },
} as const

export function selectAuthSizeClass(availableHeight: number): AuthSizeClass {
  if (availableHeight < AUTH_LAYOUT_THRESHOLDS.compactMaxAvailableHeight) {
    return 'compact'
  }
  if (availableHeight >= AUTH_LAYOUT_THRESHOLDS.tallMinAvailableHeight) {
    return 'tall'
  }
  return 'regular'
}

export function computeAuthLayoutMetrics(params: {
  windowWidth: number
  windowHeight: number
  topInset: number
  bottomInset: number
  hasTopBar: boolean
}): AuthClassMetrics {
  const topBarHeight = params.hasTopBar ? FLOATING_TOP_BAR_OCCUPIED_HEIGHT : 0
  const availableHeight = Math.max(
    0,
    params.windowHeight - params.topInset - params.bottomInset - topBarHeight
  )
  const sizeClass = selectAuthSizeClass(availableHeight)
  const preset = AUTH_CLASS_PRESETS[sizeClass]

  return {
    sizeClass,
    availableHeight,
    availableWidth: params.windowWidth,
    contentMaxWidth: AUTH_LAYOUT_THRESHOLDS.contentMaxWidth,
    ...preset,
  }
}

export function useAuthLayoutMetrics(hasTopBar: boolean): AuthClassMetrics {
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  return computeAuthLayoutMetrics({
    windowWidth: width,
    windowHeight: height,
    topInset: insets.top,
    bottomInset: insets.bottom,
    hasTopBar,
  })
}
