import { Platform } from 'react-native'
import { Colors } from './colors'

/**
 * Switch controlling whether card pills render native GlassSurface views (`true`)
 * or the lightweight non-native layered wash (`false`, default).
 * Flip this single constant to `true` to restore per-pill native GlassSurface.
 */
export const CARD_PILL_NATIVE_GLASS = false

/** The spec pills a card row shows at most (3 on his ask, so the row is not crowded). */
export const CARD_SPEC_PILL_LIMIT = 3

/** How much of the image height the light shade under the price covers (card look, lighter on his ask). */
export const CARD_IMAGE_SHADE_RATIO = 0.4

/** Fill and edge of the round white-glass buttons on a card (favourite, share). */
const CARD_ACTION_BTN_BG = 'rgba(255, 255, 255, 0.88)'
const CARD_ACTION_BTN_BORDER = 'rgba(255, 255, 255, 0.95)'

export const CardSystem = {
  /**
   * Largest text size the phone's font setting can give card and home text
   * (plan G6): bigger text still works, up to the size where a card's rows
   * would no longer fit. At the default size it changes nothing.
   */
  maxFontScale: 1.3,

  // Dimensions
  aspectRatioHeight: 140, 
  fullWidthHeight: 180,

  // Border Radius System
  radius: {
    outer: 16,
    inner: 6,
    badge: 100,
    /** The rounder pill of the v2 card look (operator row card, Dec 13: "دائرية شوية"). */
    softPill: 10,
  },

  // Liquid Glass Tokens for Cards & Capsules
  glass: {
    capsuleRadius: 6, // Restored to match original CardSystem.radius.inner (6)
    cardTint: 'rgba(255, 255, 255, 0.81)',
    // Opaque card background: cardTint (white @ 0.81) composited over the flat page
    // backgrounds cards sit on (homeBg / neutralSurface / slateSurface ≈ #F8F9FB).
    // Replaces the live per-card GlassSurface (no BlurView / GlassView per card).
    cardSolidBg: '#FEFEFE',
    unreadTint: 'rgba(0, 156, 181, 0.06)', // Subtle primary tint for unread notification cards
    cardBorderColor: Colors.border,
    capsuleTint: 'rgba(238, 242, 245, 0.55)',
    capsuleBlurWashBg: 'rgba(238, 242, 245, 0.82)',
    capsuleBorderColor: 'rgba(229, 231, 235, 0.90)',
    negotiableTint: 'rgba(0, 156, 181, 0.12)',
    negotiableBorderColor: 'rgba(0, 156, 181, 0.30)',
    dividerColor: 'rgba(17, 35, 46, 0.06)',
    actionBtnBg: CARD_ACTION_BTN_BG,
    actionBtnBorderColor: CARD_ACTION_BTN_BORDER,
    verifiedBadgeDarkBorderColor: 'rgba(0, 156, 181, 0.35)',
  },

  // Paddings and Gaps
  padding: {
    dense: 12,
  },
  gap: {
    primary: 8,
    secondary: 6,
  },

  // Shadow and Borders
  styles: {
    border: {
      borderWidth: 1,
      borderColor: Colors.border,
    },
    softShadow: Platform.select({
      ios: {
        shadowColor: Colors.primaryDark,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
    }),
    /** The round glass button on a card (favourite, share): 26pt, white glass, soft shadow. */
    glassActionButton: {
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      backgroundColor: CARD_ACTION_BTN_BG,
      borderWidth: 1,
      borderColor: CARD_ACTION_BTN_BORDER,
      ...Platform.select({
        ios: {
          shadowColor: Colors.primaryDark,
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.12,
          shadowRadius: 2,
        },
        android: {
          elevation: 2,
        },
      }),
    },
    badgeShadow: {
      shadowColor: Colors.primaryDark,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
    },
    // Semantic Backgrounds for Pills (Neutral Specs, Pale Mint for Negotiable Price)
    pillNeutral: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    pillBlue:    { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    pillAmber:   { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    pillGreen:   { backgroundColor: Colors.paleMint, borderWidth: 1, borderColor: Colors.border },
    pillRed:     { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    pillOrange:  { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    /** The mint pill of the v2 card look: pale mint, teal text, soft teal edge. */
    pillMint:    { backgroundColor: Colors.paleMint, borderWidth: 1, borderColor: Colors.primarySoft32 },
  },

  // Common Typography configurations
  typography: {
    title: {
      fontFamily: 'Almarai_800ExtraBold',
      fontSize: 14,
      lineHeight: 20,
    },
    subtitle: {
      fontFamily: 'Almarai_400Regular',
      fontSize: 11,
      lineHeight: 15,
    },
    pillText: {
      fontFamily: 'Almarai_700Bold',
      fontSize: 11,
      lineHeight: 16,
    },
    badgeText: {
      fontFamily: 'Almarai_800ExtraBold',
      fontSize: 11,
      lineHeight: 16,
      letterSpacing: 0.2,
    }
  }
}

/**
 * Shared standard card width used by Home horizontal sliders and My Listings sliders.
 * Matches Home's existing `Math.round(screenWidth * 0.6)` formula.
 */
export function getHomeStandardCardWidth(screenWidth: number): number {
  return Math.round(screenWidth * 0.6)
}

/**
 * Shared standard card image height (`CardSystem.aspectRatioHeight` = 140px).
 */
export function getHomeStandardImageHeight(): number {
  return CardSystem.aspectRatioHeight
}
