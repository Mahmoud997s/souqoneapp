import { useContext, useEffect, useMemo, useRef } from 'react'
import { useIsFocused } from 'expo-router'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import type { HomeFeedEntityType } from '../../home/api/homeFeedTypes'
import { trackFeedEvent } from '../../home/events/feedEventsQueue'
import { useSettledRow } from '../../home/events/useSettledRow'
import type { SimilarSection } from '../data/useSimilarCards'
import { PageScrollContext } from './usePageScroll'

const ENTITY_TYPES: Record<SimilarSection, HomeFeedEntityType> = {
  car: 'CAR',
  bus: 'BUS',
  equipment: 'EQUIPMENT',
  part: 'PART',
  service: 'SERVICE',
  operator: 'OPERATOR',
}

/**
 * Which cards of the similar row were seen: half of a card on screen for a second, up and down the
 * page and along the row. A card counts once per serving. The row is counted only while its page is
 * in front.
 */
export function useSimilarImpressions(section: SimilarSection, servingId: string | null, cards: UnifiedCardItem[]) {
  const page = useContext(PageScrollContext)
  const isFocused = useIsFocused()
  const sent = useRef(new Set<string>())
  const cardsRef = useRef(cards)
  cardsRef.current = cards

  const report = useMemo(
    () =>
      page && servingId
        ? (shown: number[]) => {
            for (const position of shown) {
              const card = cardsRef.current[position]
              const key = `${servingId}:${card.id}`
              if (sent.current.has(key)) continue
              sent.current.add(key)
              trackFeedEvent({
                type: 'impression',
                entityType: ENTITY_TYPES[section],
                entityId: card.id,
                source: 'similar',
                servingId,
                position,
              })
            }
          }
        : null,
    [page, section, servingId],
  )
  const { cardRef, settle, cancel, scrollHandlers } = useSettledRow({
    count: cards.length,
    report,
    measureArea: page?.measureShownArea,
  })

  useEffect(() => {
    if (!page || !isFocused) return undefined
    settle()
    const leave = page.join({ moving: cancel, stopped: settle })
    return () => {
      leave()
      cancel()
    }
  }, [page, isFocused, settle, cancel])

  return { servingId, cardRef, scrollHandlers }
}
