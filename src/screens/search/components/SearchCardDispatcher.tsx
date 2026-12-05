import React from 'react'
import { useWindowDimensions } from 'react-native'
import { router, type Href } from 'expo-router'
import { type GlassSupport } from '../../../components/navigation/glassSupport'
import { logWarn } from '../../../utils/safeLog'
import {
  SEARCH_TYPES,
  resolveSearchHitType,
  type SearchHit,
} from '../searchTypes'

export { SEARCH_OPERATOR_WIDTH_RATIO } from '../searchTypes'

interface SearchCardDispatcherProps {
  item: SearchHit
  glassSupport?: GlassSupport
}

/** Unknown raw types already reported in this JS session (dev-only, one log per type). */
const reportedUnknownTypes = new Set<string>()

function reportUnknownType(item: SearchHit): void {
  const raw = String(item?._entityType || item?.entityType || item?.type || item?.category || '')
  if (reportedUnknownTypes.has(raw)) return
  reportedUnknownTypes.add(raw)
  logWarn('SearchCardDispatcher', new Error(`Unknown search hit type "${raw}" (not rendered)`))
}

/** Normalizes item images from a flat Meilisearch document (unchanged until Part 2 mappers). */
function normalizeSearchHit(item: SearchHit): SearchHit {
  if (!item) return item
  const copy = { ...item }
  const singleUrl = copy.imageUrl || copy.image || copy.raw?.imageUrl || copy.raw?.image
  if ((!copy.images || copy.images.length === 0) && singleUrl) {
    copy.images = [{ url: singleUrl }]
  }
  if (copy.raw) {
    copy.raw = { ...copy.raw }
    if ((!copy.raw.images || copy.raw.images.length === 0) && singleUrl) {
      copy.raw.images = [{ url: singleUrl }]
    }
  }
  return copy
}

/**
 * Renders a search hit through the search type registry (D-451 §2).
 * All hooks run before any early return; a hit whose type is not in the registry (jobs,
 * missing or unknown type) renders nothing and is reported once in __DEV__.
 */
export const SearchCardDispatcher = React.memo(function SearchCardDispatcher({
  item,
  glassSupport,
}: SearchCardDispatcherProps) {
  const { width: windowWidth } = useWindowDimensions()
  const normalizedItem = React.useMemo(() => normalizeSearchHit(item), [item])
  const entityType = React.useMemo(() => resolveSearchHitType(normalizedItem), [normalizedItem])

  React.useEffect(() => {
    if (item && !entityType) reportUnknownType(item)
  }, [item, entityType])

  if (!item || !entityType) return null

  const config = SEARCH_TYPES[entityType]
  const handlePress = () => {
    const id = String(normalizedItem.id || normalizedItem._id || '')
    router.push(config.detailRoute(id) as Href)
  }

  return config.renderCard({ item: normalizedItem, onPress: handlePress, glassSupport, windowWidth })
})
