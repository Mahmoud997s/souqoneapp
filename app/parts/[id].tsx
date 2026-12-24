import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { PartDetailPage } from '../../src/features/listing-detail/pages/PartDetailPage'
import { useListingViewEvents } from '../../src/features/home/events/useListingViewEvents'

/**
 * Route: /parts/[id]
 * The ad's detail route connecting to the shared detail page.
 */
export default function PartDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  useListingViewEvents('PART', id)
  return <PartDetailPage id={id ?? ''} />
}
