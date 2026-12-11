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

interface SearchCardDispatcherProps {
  item: SearchHit
  glassSupport?: GlassSupport
  /** Only the search screen passes this: its cards hide the seller's photo and name. */
  hideSeller?: boolean
}

/** Unknown raw types already reported in this JS session (dev-only, one log per type). */
const reportedUnknownTypes = new Set<string>()

function reportUnknownType(item: SearchHit): void {
  const raw = String(item?._entityType || item?.entityType || item?.type || item?.category || '')
  if (reportedUnknownTypes.has(raw)) return
  reportedUnknownTypes.add(raw)
  logWarn('SearchCardDispatcher', new Error(`Unknown search hit type "${raw}" (not rendered)`))
}

/**
 * Renders a search hit through the search type registry (D-451 §2, D-453 §2).
 * All hooks run before any early return; a hit whose type is not in the registry (jobs,
 * missing or unknown type) renders nothing and is reported once in __DEV__.
 */
export const SearchCardDispatcher = React.memo(function SearchCardDispatcher({
  item,
  glassSupport,
  hideSeller = false,
}: SearchCardDispatcherProps) {
  const { width: windowWidth } = useWindowDimensions()
  const entityType = React.useMemo(() => resolveSearchHitType(item), [item])
  const hitKey = `${entityType ?? 'unknown'}:${String(item?.id ?? item?._id ?? '')}`
  const mappedItem = React.useMemo(
    () => (entityType && !item?.raw ? SEARCH_TYPES[entityType].mapHit(item) : item),
    [entityType, hitKey, item]
  )

  React.useEffect(() => {
    if (item && !entityType) reportUnknownType(item)
  }, [item, entityType])

  if (!item || !entityType) return null

  const config = SEARCH_TYPES[entityType]
  const handlePress = () => {
    const id = String(item.id || item._id || '')
    router.push(config.detailRoute(id) as Href)
  }

  return config.renderCard({
    item: mappedItem,
    onPress: handlePress,
    glassSupport,
    windowWidth,
    hideSeller,
  })
})
