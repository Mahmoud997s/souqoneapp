import React, { useCallback } from 'react'
import { useRouter } from 'expo-router'
import { useSimilarCards, type SimilarSection } from '../../../../hooks/listing-detail/useSimilarCards'
import { toExpoHref } from '../../../../navigation/authRedirect'
import { CardRow } from '../parts/CardRow'

export interface SimilarBlockProps {
  section: SimilarSection
  /** The ad on the page. */
  id: string
  browseRoute: string
}

const TITLES: Partial<Record<SimilarSection, string>> = { service: 'خدمات مشابهة', operator: 'مشغّلون مشابهون' }

/** The ads like this one. It reads its own data and takes no room when there are none to show. */
export function SimilarBlock({ section, id, browseRoute }: SimilarBlockProps) {
  const router = useRouter()
  const { data: items } = useSimilarCards(section, id)
  const seeAll = useCallback(() => router.push(toExpoHref(browseRoute)), [router, browseRoute])
  if (!items || items.length === 0) return null
  return <CardRow testID="detail-similar" title={TITLES[section] ?? 'إعلانات مشابهة'} items={items} onSeeAll={seeAll} />
}
