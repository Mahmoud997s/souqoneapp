import { Platform, type ViewStyle } from 'react-native'
import { Colors, withAlpha } from './colors'

/**
 * The one place that turns a shadow design into a view style.
 *
 * iOS: a layer shadow (shadowColor / shadowOpacity / shadowRadius / shadowOffset) is only cheap
 * when the view has a solid background. Otherwise Core Animation renders it from the view's
 * pixels in an extra offscreen pass every time the view is drawn, and React Native 0.88 logs
 * "(ADVICE) ... cannot calculate shadow efficiently". `boxShadow` is drawn from the view's
 * rounded-rect path whatever its background, so every shadow here uses it on iOS.
 * React Native draws a box shadow with layer shadowRadius = blurRadius / 2 (RCTBoxShadow.mm),
 * so blurRadius = 2 * radius keeps the exact shadow the design was written with.
 *
 * Android: `elevation` exactly as before. `shadowColor` is kept only where the old style also
 * set it on Android (`tintAndroid`), because Android 9+ tints the elevation shadow with it.
 *
 * Every style is built once, at module load, never per render.
 */
export interface ShadowSpec {
  /** Opaque shadow color. */
  color: string
  offsetY: number
  opacity: number
  /** The iOS layer shadowRadius the design was written with. */
  radius: number
  /** Android elevation. Left out where Android had no elevation. */
  elevation?: number
  /** True where the old style also gave Android the shadowColor. */
  tintAndroid?: boolean
  /**
   * Alpha of the view's own fill when it is see-through and not glass (for example white at 45%).
   * A layer shadow is cast by the view's pixels, so such a view cast its shadow at that share of
   * the opacity; the box shadow keeps that same strength.
   */
  fillOpacity?: number
}

export function createShadow(spec: ShadowSpec): ViewStyle {
  if (Platform.OS === 'android') {
    return {
      ...(spec.tintAndroid ? { shadowColor: spec.color } : null),
      ...(spec.elevation !== undefined ? { elevation: spec.elevation } : null),
    }
  }
  return {
    boxShadow: [
      {
        offsetX: 0,
        offsetY: spec.offsetY,
        blurRadius: spec.radius * 2,
        spreadDistance: 0,
        color: withAlpha(spec.color, spec.opacity * (spec.fillOpacity ?? 1)),
      },
    ],
  }
}

/** Removes a shadow that an earlier style in the same array set, on both platforms. */
export const NoShadow: ViewStyle = Platform.OS === 'android' ? { elevation: 0 } : { boxShadow: [] }

/** Shadow designs used in more than one place. Spread one into createShadow to vary it. */
export const ShadowSpecs = {
  card: { color: Colors.primaryDark, offsetY: 4, opacity: 0.05, radius: 10, elevation: 2, tintAndroid: true },
  card2: { color: Colors.primaryDark, offsetY: 6, opacity: 0.08, radius: 16, elevation: 4, tintAndroid: true },
  floating: { color: Colors.primary, offsetY: 8, opacity: 0.15, radius: 20, elevation: 8, tintAndroid: true },
  popover: { color: Colors.primaryDark, offsetY: 10, opacity: 0.22, radius: 24, elevation: 10, tintAndroid: true },

  /** Profile, settings and admin cards. */
  softCard: { color: Colors.slateHeading, offsetY: 2, opacity: 0.04, radius: 8, elevation: 1.5 },
  /** Wizard and operator step cards. */
  wizardCard: { color: Colors.slateHeading, offsetY: 2, opacity: 0.04, radius: 4, elevation: 1.5 },
  /** "Draft saved" badge on the publish wizards. */
  draftBadge: { color: Colors.primaryDark, offsetY: 2, opacity: 0.04, radius: 6, elevation: 1 },
  /** Small wizard choice tiles. */
  hairline: { color: Colors.slateHeading, offsetY: 2, opacity: 0.03, radius: 4, elevation: 1 },
  /** Loading placeholder cards. */
  skeletonCard: { color: Colors.slateHeading, offsetY: 4, opacity: 0.05, radius: 10, elevation: 2 },
  /** Logout and other danger rows. */
  danger: { color: Colors.dangerBright, offsetY: 2, opacity: 0.08, radius: 6, elevation: 2 },
  /** Small raised blocks (help button, draft gallery thumbnails). */
  raisedSmall: { color: Colors.slateHeading, offsetY: 2, opacity: 0.1, radius: 4, elevation: 2, tintAndroid: true },
  /** Filled primary buttons on empty states. */
  primaryButton: { color: Colors.primary, offsetY: 2, opacity: 0.15, radius: 4, elevation: 2, tintAndroid: true },
  /** Selected segmented tab. */
  activeTab: { color: Colors.primaryDark, offsetY: 1.5, opacity: 0.12, radius: 3, elevation: 2 },
  /** Category tiles in the glass categories grid. */
  categoryTile: { color: Colors.primaryDark, offsetY: 2, opacity: 0.05, radius: 4, elevation: 2, tintAndroid: true },
  /** Glass top bars and sticky headers. */
  topBar: { color: Colors.slateHeading, offsetY: 2, opacity: 0.05, radius: 8, elevation: 3 },
  /** Round 38pt top-bar buttons. */
  topBarButton: { color: Colors.primaryDark, offsetY: 1, opacity: 0.05, radius: 3, elevation: 1, tintAndroid: true },
  /** Floating glass bottom bar, floating top bar and glass hero cards. */
  glassBar: { color: Colors.primaryDark, offsetY: 6, opacity: 0.08, radius: 14, elevation: 6 },
  /** Listing cards. */
  listingCard: { color: Colors.primaryDark, offsetY: 4, opacity: 0.05, radius: 10, elevation: 3 },
  /** Badges on listing cards. */
  cardBadge: { color: Colors.primaryDark, offsetY: 1, opacity: 0.1, radius: 2, elevation: 2, tintAndroid: true },
  /** Modal sheet card. */
  sheetCard: { color: Colors.shadowBlack, offsetY: 10, opacity: 0.2, radius: 20, elevation: 10 },
} as const satisfies Record<string, ShadowSpec>

/** The styles of ShadowSpecs, built once. */
export const Shadows = {
  card: createShadow(ShadowSpecs.card),
  card2: createShadow(ShadowSpecs.card2),
  floating: createShadow(ShadowSpecs.floating),
  popover: createShadow(ShadowSpecs.popover),
  softCard: createShadow(ShadowSpecs.softCard),
  wizardCard: createShadow(ShadowSpecs.wizardCard),
  draftBadge: createShadow(ShadowSpecs.draftBadge),
  hairline: createShadow(ShadowSpecs.hairline),
  skeletonCard: createShadow(ShadowSpecs.skeletonCard),
  danger: createShadow(ShadowSpecs.danger),
  raisedSmall: createShadow(ShadowSpecs.raisedSmall),
  primaryButton: createShadow(ShadowSpecs.primaryButton),
  activeTab: createShadow(ShadowSpecs.activeTab),
  categoryTile: createShadow(ShadowSpecs.categoryTile),
  topBar: createShadow(ShadowSpecs.topBar),
  topBarButton: createShadow(ShadowSpecs.topBarButton),
  glassBar: createShadow(ShadowSpecs.glassBar),
  listingCard: createShadow(ShadowSpecs.listingCard),
  cardBadge: createShadow(ShadowSpecs.cardBadge),
  sheetCard: createShadow(ShadowSpecs.sheetCard),
} as const satisfies Record<keyof typeof ShadowSpecs, ViewStyle>
