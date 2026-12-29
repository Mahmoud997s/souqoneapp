/**
 * Responsive layout metrics for auth and account screens across iPhone portrait sizes and iPad
 * compatibility windows (D-419 Addendum B: B1, B2, B3, B6).
 *
 * Size class is derived strictly from REAL available height (windowHeight - topInset - bottomInset - topBarHeight),
 * never from hard-coded device names.
 */

import { useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Spacing } from '../../../constants/spacing'
import { FLOATING_TOP_BAR_OCCUPIED_HEIGHT } from '../../../components/navigation/FloatingGlassTopBar'

type AuthSizeClass = 'compact' | 'regular' | 'tall'

export const AUTH_LAYOUT_THRESHOLDS = {
  /** Available height strictly below this selects `compact` (e.g. SE 375x667, 8 Plus 414x736). */
  compactMaxAvailableHeight: 665,
  /** Available height >= this selects `tall` (e.g. 14 Plus 428x926, 15/16 Pro Max 430x932..440x956). */
  tallMinAvailableHeight: 785,
  /** Maximum centered content column width on wide/iPad compatibility windows (Addendum B3). */
  contentMaxWidth: 440,
} as const

interface AuthClassMetrics {
  sizeClass: AuthSizeClass
  contentMaxWidth: number
  horizontalPadding: number
  sectionGap: number
  /** Extra bottom padding on vertically centered auth screens for optical centering (Addendum F4). */
  opticalCenterBottomPadding: number
}

const AUTH_CLASS_PRESETS: Record<AuthSizeClass, Omit<AuthClassMetrics, 'sizeClass' | 'contentMaxWidth'>> = {
  compact: { horizontalPadding: Spacing.space4, sectionGap: Spacing.space3, opticalCenterBottomPadding: Spacing.space4 },
  regular: { horizontalPadding: Spacing.space5, sectionGap: Spacing.space4, opticalCenterBottomPadding: 40 },
  tall: { horizontalPadding: Spacing.space5, sectionGap: Spacing.space5, opticalCenterBottomPadding: 40 },
}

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

  return { sizeClass, contentMaxWidth: AUTH_LAYOUT_THRESHOLDS.contentMaxWidth, ...AUTH_CLASS_PRESETS[sizeClass] }
}

export function useAuthLayoutMetrics(hasTopBar: boolean): AuthClassMetrics {
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  return computeAuthLayoutMetrics({
    windowHeight: height,
    topInset: insets.top,
    bottomInset: insets.bottom,
    hasTopBar,
  })
}
