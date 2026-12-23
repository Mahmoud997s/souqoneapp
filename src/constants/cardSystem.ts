import { Colors } from './colors'
import { Shadows } from './shadows'

export const CardSystem = {
  /** The most the phone's font setting enlarges card and home text: past it a card's rows no longer fit. */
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
    /** Pale mint with a soft teal edge, for teal text. */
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
