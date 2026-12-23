import React, { createContext, useContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { gradientPoints } from '../../../utils/gradientPoints'
import { LightSweep, type Light } from '../../ui/motion/LightSweep'
import { FEATURED_CARD_WIDTH, FEATURED_PHOTO_HEIGHT } from '../featuredCardLayout'

/**
 * How far the light over the quick picks' photos has gone, from 0 to 1. The page that shows them
 * moves it, once for all of its cards. Without it no light is drawn.
 */
export const FeaturedGlowContext = createContext<SharedValue<number> | null>(null)

/** The side it goes to. This word is all there is to change. */
const TOWARDS = 'right'
/** Soft at both sides, and leaning (his recording, Dec 23). */
const LIGHT: Light = {
  colors: [Colors.barFadeEnd, Colors.whiteAlpha35, Colors.barFadeEnd],
  stops: [0.22, 0.5, 0.78],
  ...gradientPoints(110, FEATURED_CARD_WIDTH, FEATURED_PHOTO_HEIGHT),
}

/** The light that passes over a quick pick's photo from time to time. It lies on the photo, under its marks. */
export function FeaturedGlow() {
  const progress = useContext(FeaturedGlowContext)
  if (!progress) return null
  return <LightSweep testID="card-featured-glow" light={LIGHT} progress={progress} towards={TOWARDS} width={FEATURED_CARD_WIDTH} />
}
