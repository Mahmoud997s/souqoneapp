import { StyleSheet, Platform } from 'react-native'
import { Colors } from './colors'
import { Spacing } from './spacing'
import { Radius } from './radius'
import { BottomBarTokens } from './bottomBarTokens'

/**
 * TopBarTokens
 * Single source of truth for the glassmorphic compact navigation bar styling,
 * shared between AnimatedHeroHeader (compact state) and DetailTopBar.
 * Extracted per task D-160 to guarantee 100% visual parity without style drift.
 */
export const TopBarTokens = {
  // Layout Dimensions
  rowHeight: 44,
  rowPaddingHorizontal: Spacing.space3, // 12
  rowGap: 6,
  topPadOffset: 6,
  bottomPad: 6,
  /**
   * Detail top bar fixed body height (excluding insets.top):
   * topPadOffset (6) + rowHeight (44) + bottomPad (6) = 56.
   * Total bar height in absolute overlay mode = insets.top + detailTopBarBodyHeight.
   */
  detailTopBarBodyHeight: 56,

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
  shadow: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 3,
    },
  }),

  // Ice Glass Unified Control Fill (D-182a2: derived from expanded Home header composite rgb(249,252,254) = #F9FCFE)
  iceGlass: '#F9FCFE',
  searchPillFill: '#F9FCFE',

  // Circular Action Buttons (38x38)
  buttonSize: 38,
  buttonRadius: 19,
  buttonBg: '#F9FCFE',
  buttonBorderColor: Colors.border,
  buttonBorderWidth: 1,
  buttonIconSize: 19,
  buttonIconColor: Colors.primary,
  legacyNavIconColor: '#1E293B',
  buttonHitSlop: { top: 3, bottom: 3, left: 3, right: 3 }, // 38 + 6 = 44 minimum touch target
  buttonShadow: {
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },

  // Compact Search Bar (38h)
  searchHeight: 38,
  searchRadius: Radius.pill,
  searchBg: '#F9FCFE', // Retires #EEF2F5; unified with iceGlass (#F9FCFE)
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

/**
 * The search bar's surface (the smart home header bar): an ice backing under the
 * app glass washed with the same ice. One source for every surface that has to
 * match it (the smart home bottom bar, Dec 13).
 */
export const SearchBarSurface = {
  backingColor: TopBarTokens.iceGlass,
  washColor: TopBarTokens.iceGlass,
} as const

export type SearchBarSurfaceValue = typeof SearchBarSurface

/**
 * The one glass face of the smart home's controls (prototype approved Dec 14),
 * in two presets: on the brand fill (header controls) and on a light surface
 * (the categories card's tiles and chevrons). Liquid glass goes under it where
 * the phone has it.
 */
export const GlassFaceTokens = {
  onBrand: {
    backing: 'rgba(249, 252, 254, 0.88)',
    borderColor: 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1,
    /** Inner top highlight and the soft teal shadow under each control. */
    shadow: 'inset 0px 1px 0px rgba(255, 255, 255, 0.9), 0px 2px 6px rgba(0, 70, 75, 0.18)',
  },
  onLight: {
    backing: TopBarTokens.iceGlass,
    borderColor: 'rgba(229, 231, 235, 0.8)',
    borderWidth: 1,
    shadow: '0px 1px 3px rgba(25, 36, 53, 0.05)',
  },
} as const

export type GlassFacePreset = keyof typeof GlassFaceTokens

/** The smart home header in the brand fill: its text is white, its controls take GlassFaceTokens.onBrand. */
export const BrandHeaderTokens = {
  logoBorderWidth: 1.5,
  /** The filter button inside the search bar: plain white, no second glass. */
  filterBg: '#FFFFFF',
  filterBorderColor: GlassFaceTokens.onLight.borderColor,
  titleColor: '#FFFFFF',
  subtitleColor: 'rgba(255, 255, 255, 0.92)',
  textShadowColor: 'rgba(0, 60, 65, 0.25)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 2,
  /** The open header's wavy bottom edge: page colour under the curve, white rim on it. */
  waveHeight: 10,
  waveRimColor: 'rgba(255, 255, 255, 0.7)',
  waveFadeMs: 180,
} as const

/**
 * The smart home's categories card (prototype `.hc-card`, approved Dec 14): the
 * header's glass material in a card, glass tiles, and the browse bar in the brand fill.
 */
export const CategoryCardTokens = {
  radius: 15,
  borderColor: Colors.border,
  shadow: '0px 2px 8px rgba(15, 23, 42, 0.05)',
  /** White glyph on the icon square, with a soft teal shadow under it. */
  glyphShadowColor: 'rgba(0, 70, 75, 0.35)',
  wideSubColor: '#F7FFFF',
  wideDividerColor: 'rgba(255, 255, 255, 0.75)',
  wideChevronBg: '#E8FEFD',
  wideChevronShadow: '0px 1px 3px rgba(0, 60, 65, 0.2)',
  wideChevronColor: '#075A61',
} as const
