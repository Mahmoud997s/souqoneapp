import React, { createContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import { FeaturedEdgeTurnContext } from '../../../../components/cards/parts/FeaturedEdge'
import { FeaturedGlowContext } from '../../../../components/cards/parts/FeaturedGlow'
import { useCardGlow, useEdgeTurn, useMayTurn, useTilesGlow } from '../../hooks/useHomeMotion'

/** How far the light over the sections' pictures has gone, from 0 to 1: one for all of them, and for the banners. */
export const TilesGlowContext = createContext<SharedValue<number> | null>(null)
/** The banners may turn by themselves now. */
export const BannersTurnContext = createContext<SharedValue<boolean> | null>(null)

interface HomeMotionProps {
  picksShown: SharedValue<boolean>
  bannersShown: SharedValue<boolean>
  /** The sections' pictures stand under the banners, so they are the last of the two to leave the screen. */
  tilesShown: SharedValue<boolean>
  isPageOpen: boolean
}

/**
 * Moves the lights of the page inside it: one goes round the quick picks' edges, one passes over their photos,
 * and one over the banners and the sections' pictures. It also says when the banners turn. None draws the page again.
 */
export function HomeMotion({ picksShown, bannersShown, tilesShown, isPageOpen, children }: React.PropsWithChildren<HomeMotionProps>) {
  return (
    <FeaturedEdgeTurnContext.Provider value={useEdgeTurn({ areShown: picksShown, isPageOpen })}>
      <FeaturedGlowContext.Provider value={useCardGlow({ areShown: picksShown, isPageOpen })}>
        <TilesGlowContext.Provider value={useTilesGlow({ areShown: tilesShown, isPageOpen })}>
          <BannersTurnContext.Provider value={useMayTurn({ areShown: bannersShown, isPageOpen })}>{children}</BannersTurnContext.Provider>
        </TilesGlowContext.Provider>
      </FeaturedGlowContext.Provider>
    </FeaturedEdgeTurnContext.Provider>
  )
}
