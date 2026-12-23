import React from 'react'
import { FeaturedEdgeTurnContext } from '../../../../components/cards/parts/FeaturedEdge'
import { FeaturedGlowContext } from '../../../../components/cards/parts/FeaturedGlow'
import { useCardGlow, useEdgeTurn, type QuickPicksOnScreen } from '../../hooks/useQuickPicksMotion'

/** Moves the quick picks inside it: a light goes round their edges, and another passes over their photos. Neither needs the other. */
export function QuickPicksMotion({ children, ...onScreen }: React.PropsWithChildren<QuickPicksOnScreen>) {
  return (
    <FeaturedEdgeTurnContext.Provider value={useEdgeTurn(onScreen)}>
      <FeaturedGlowContext.Provider value={useCardGlow(onScreen)}>{children}</FeaturedGlowContext.Provider>
    </FeaturedEdgeTurnContext.Provider>
  )
}
