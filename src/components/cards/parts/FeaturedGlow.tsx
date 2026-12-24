import React, { createContext, useContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import { PhotoGlow } from '../../ui/motion/PhotoGlow'
import { FEATURED_CARD_WIDTH, FEATURED_PHOTO_HEIGHT } from '../featuredCardLayout'

/**
 * How far the light over the quick picks' photos has gone, from 0 to 1. The page that shows them
 * moves it, once for all of its cards and its banners. Without it no light is drawn.
 */
export const FeaturedGlowContext = createContext<SharedValue<number> | null>(null)

/** The light that passes over a quick pick's photo from time to time. It lies on the photo, under its marks. */
export function FeaturedGlow() {
  const progress = useContext(FeaturedGlowContext)
  if (!progress) return null
  return <PhotoGlow testID="card-featured-glow" progress={progress} width={FEATURED_CARD_WIDTH} height={FEATURED_PHOTO_HEIGHT} />
}
