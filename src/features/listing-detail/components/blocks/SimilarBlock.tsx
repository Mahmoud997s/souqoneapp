import React, { useCallback } from 'react'
import { useRouter } from 'expo-router'
import { useSimilarCards, type SimilarSection } from '../../data/useSimilarCards'
import { toExpoHref } from '../../../../navigation/authRedirect'
import { useSimilarImpressions } from '../../hooks/useSimilarImpressions'
import { CardRow } from '../parts/CardRow'

export interface SimilarBlockProps {
  section: SimilarSection
  /** The ad on the page. */
  id: string
  browseRoute: string
}

const TITLES: Partial<Record<SimilarSection, string>> = { service: 'خدمات مشابهة', operator: 'مشغّلون مشابهون' }
/** Said where no card is close to the ad, so none is called like it. */
const ONLY_RELATED_TITLE = 'إعلانات أخرى من القسم'
const NO_CARDS: never[] = []

/** The ads like this one. It reads its own data and takes no room when there are none to show. */
export function SimilarBlock({ section, id, browseRoute }: SimilarBlockProps) {
  const router = useRouter()
  const { data } = useSimilarCards(section, id)
  const tracking = useSimilarImpressions(section, data?.servingId ?? null, data?.cards ?? NO_CARDS)
  const seeAll = useCallback(() => router.push(toExpoHref(browseRoute)), [router, browseRoute])
  if (!data || data.cards.length === 0) return null
  const title = data.isOnlyRelated ? ONLY_RELATED_TITLE : (TITLES[section] ?? 'إعلانات مشابهة')
  return <CardRow testID="detail-similar" title={title} items={data.cards} onSeeAll={seeAll} tracking={tracking} />
}
