import { Colors } from './colors'
import { Shadows } from './shadows'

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
  },

  // Liquid Glass Tokens for Cards & Capsules
  glass: {
    cardTint: 'rgba(255, 255, 255, 0.81)',
    unreadTint: 'rgba(0, 156, 181, 0.06)', // Subtle primary tint for unread notification cards
    cardBorderColor: Colors.border,
    capsuleTint: 'rgba(238, 242, 245, 0.55)',
    capsuleBlurWashBg: 'rgba(238, 242, 245, 0.82)',
    capsuleBorderColor: 'rgba(229, 231, 235, 0.90)',
    negotiableBorderColor: 'rgba(0, 156, 181, 0.30)',
    verifiedBadgeDarkBorderColor: 'rgba(0, 156, 181, 0.35)',
  },

  // Paddings and Gaps
  padding: {
    dense: 12,
  },
  gap: {
    secondary: 6,
  },

  // Shadow and Borders
  styles: {
    border: {
      borderWidth: 1,
      borderColor: Colors.border,
    },
    softShadow: Shadows.listingCard,
    // Semantic Backgrounds for Pills (Neutral Specs, Pale Mint for Negotiable Price)
    pillNeutral: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    pillBlue:    { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    pillAmber:   { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
    pillGreen:   { backgroundColor: Colors.paleMint, borderWidth: 1, borderColor: Colors.border },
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
