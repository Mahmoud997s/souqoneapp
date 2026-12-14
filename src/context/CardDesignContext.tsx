/**
 * CardDesignContext
 * ─────────────────────────────────────────────────────────
 * Which card look the app draws. 'legacy' is the look every user has today;
 * 'v2' is the new card look (Dec 13 operator card first) that ships behind the
 * smart home flag, so only viewers the server lets into the new home see it.
 *
 * Cards read the look with useCardDesign(). Without a provider the look is
 * 'legacy', so a screen or a test that never mounts one keeps today's cards.
 */
import React, { createContext, useContext } from 'react'

export type CardDesign = 'legacy' | 'v2'

const CardDesignContext = createContext<CardDesign>('legacy')

export function CardDesignProvider({ design, children }: { design: CardDesign; children: React.ReactNode }) {
  return <CardDesignContext.Provider value={design}>{children}</CardDesignContext.Provider>
}

export function useCardDesign(): CardDesign {
  return useContext(CardDesignContext)
}
