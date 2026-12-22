import React from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import { SearchFiltersSheet, type SearchFilterDraft } from '../../src/screens/search/components/SearchFiltersSheet'
import { parseSearchTabParam } from '../../src/screens/search/searchTypes'

function readParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) || ''
}

/**
 * Route: /(modals)/filters (transparent modal). Params contract:
 * category, q, minPrice, maxPrice, condition, dealType, availableNow, governorateId, wilayaId (D-451 §4, D-453 §5).
 * The UI is the shared browse filter sheet (SearchFiltersSheet).
 */
export default function FiltersModal() {
  const params = useLocalSearchParams<{
    category?: string
    q?: string
    minPrice?: string
    maxPrice?: string
    condition?: string
    dealType?: string
    availableNow?: string
    governorateId?: string
    wilayaId?: string
  }>()

  const initialDraft: SearchFilterDraft = {
    minPrice: readParam(params.minPrice),
    maxPrice: readParam(params.maxPrice),
    condition: readParam(params.condition) || 'ALL',
    dealType: readParam(params.dealType) || 'ALL',
    availableNow: readParam(params.availableNow) === 'true',
    governorateId: readParam(params.governorateId),
    wilayaId: readParam(params.wilayaId),
  }

  return (
    <SearchFiltersSheet
      visible
      onClose={() => router.back()}
      category={parseSearchTabParam(params.category)}
      query={readParam(params.q)}
      initialDraft={initialDraft}
    />
  )
}
