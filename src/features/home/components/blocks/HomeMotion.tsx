import React, { createContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import { FeaturedEdgeTurnContext } from '../../../../components/cards/parts/FeaturedEdge'
import { FeaturedGlowContext } from '../../../../components/cards/parts/FeaturedGlow'
import { useCardGlow, useEdgeTurn, useTilesGlow } from '../../hooks/useHomeMotion'

/** How far the light over the sections' pictures has gone, from 0 to 1: one for all of them. */
export const TilesGlowContext = createContext<SharedValue<number> | null>(null)

interface HomeMotionProps {
  picksShown: SharedValue<boolean>
  tilesShown: SharedValue<boolean>
  isPageOpen: boolean
}

/**
 * Moves the lights of the page inside it: one goes round the quick picks' edges, one passes over their photos,
 * and one over the sections' pictures. None needs another, and none draws the page again.
 */
export function HomeMotion({ picksShown, tilesShown, isPageOpen, children }: React.PropsWithChildren<HomeMotionProps>) {
  const picks = { areShown: picksShown, isPageOpen }
  const tiles = { areShown: tilesShown, isPageOpen }
  return (
    <FeaturedEdgeTurnContext.Provider value={useEdgeTurn(picks)}>
      <FeaturedGlowContext.Provider value={useCardGlow(picks)}>
        <TilesGlowContext.Provider value={useTilesGlow(tiles)}>{children}</TilesGlowContext.Provider>
      </FeaturedGlowContext.Provider>
    </FeaturedEdgeTurnContext.Provider>
  )
}
