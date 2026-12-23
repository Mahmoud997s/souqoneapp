import { Colors } from './colors'
import { Spacing } from './spacing'
import { Radius } from './radius'
import { BottomBarTokens } from './bottomBarTokens'
import { Shadows } from './shadows'

/**
 * TopBarTokens
 * Single source of truth for the glassmorphic compact navigation bar styling,
 * used by the app's glass bars.
 * Extracted per task D-160 to guarantee 100% visual parity without style drift.
 */
export const TopBarTokens = {
  // Layout Dimensions
  rowHeight: 44,
  rowPaddingHorizontal: Spacing.space3, // 12
  rowGap: 6,
  topPadOffset: 6,

  // Glass Background Layers
  blurIntensity: 65,
  blurTint: 'light' as const,
  blurMethod: 'dimezisBlurView' as const,
  whiteWashBg: BottomBarTokens.whiteWashBg,
  tintOverlayColor: Colors.primary,
  tintOverlayOpacity: 0.03,
  gridPatternSize: 30,
  gridStrokeColor: Colors.forestGreen,
  gridStrokeOpacity: 0.05,
  gridStrokeWidth: 1,
  borderBottomColor: Colors.border,
  borderBottomWidth: 1,

  // Segmented category tabs tokens (SearchCategoryTabs)
  categoryTrackBg: '#f1f5f9',
  categoryTabBg: '#ffffff',

  // Outer Elevation Shadow
  shadow: Shadows.topBar,

  // Ice Glass Unified Control Fill (D-182a2: derived from expanded Home header composite rgb(249,252,254) = #F9FCFE)
  iceGlass: '#F9FCFE',
  searchPillFill: '#F9FCFE',

  // Circular Action Buttons (38x38)
  buttonSize: 38,
  buttonRadius: 19,
  buttonBorderColor: Colors.border,
  buttonBorderWidth: 1,
  buttonIconSize: 19,
  buttonIconColor: Colors.primary,
  legacyNavIconColor: '#1E293B',
  buttonHitSlop: { top: 3, bottom: 3, left: 3, right: 3 }, // 38 + 6 = 44 minimum touch target
  buttonShadow: {
    ...Shadows.topBarButton,
  },

  // Compact Search Bar (38h)
  searchHeight: 38,
  searchRadius: Radius.pill,
  searchBorderColor: Colors.border,
  searchBorderWidth: 1,
  searchPaddingHorizontal: 10,
  searchGap: 6,
  searchIconSize: 16,
  searchIconColor: Colors.primary,
  searchIconOpacity: 0.8,
  searchTextColor: Colors.textMuted,
  searchPlaceholderColor: Colors.placeholder,
  searchFontFamily: 'Almarai_400Regular',
  searchFontSize: 12,
  searchLineHeight: 16,

  // Clear Button
  clearIconSize: 16,
  clearIconColor: Colors.placeholder,

  // Typography
  titleFontFamily: 'Almarai_800ExtraBold',
  titleFontSize: 16,
  titleLineHeight: 22,
  subTitleFontFamily: 'Almarai_400Regular',
  subTitleFontSize: 12,
  subTitleLineHeight: 16,
} as const

/**
 * DetailLayoutTokens
 * Shared layout constants for listing detail screens (cars, buses, equipment,
 * parts, services, operators) to keep bottom scroll clearance aligned with
 * sticky action / owner manage bars.
 */
export const DetailLayoutTokens = {
  /** Base clearance above safe-area bottom inset for sticky action / owner manage bars. */
  stickyBarContentPadding: 104,
  /** Default bottom padding when no sticky bottom bar is rendered. */
  noBarContentPadding: 40,
} as const

/** The one glass face of the brand header's controls. Liquid glass goes under it where the phone has it. */
export const GlassFaceTokens = {
  backing: 'rgba(249, 252, 254, 0.88)',
  borderColor: 'rgba(255, 255, 255, 0.75)',
  borderWidth: 1,
  /** Inner top highlight and the soft teal shadow under each control. */
  shadow: 'inset 0px 1px 0px rgba(255, 255, 255, 0.9), 0px 2px 6px rgba(0, 70, 75, 0.18)',
} as const

/** The brand header's white text, and the edge of the photo beside it. */
export const BrandHeaderTokens = {
  photoBorderWidth: 1.5,
  titleColor: '#FFFFFF',
  subtitleColor: 'rgba(255, 255, 255, 0.92)',
  textShadowColor: 'rgba(0, 60, 65, 0.25)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 2,
} as const
