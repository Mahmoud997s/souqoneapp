import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { BusDetailPage } from '../../src/features/listing-detail/pages/BusDetailPage'
import { useListingViewEvents } from '../../src/features/home/events/useListingViewEvents'

/**
 * Route: /buses/[id]
 * The ad's detail route connecting to the shared detail page.
 */
export default function BusDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  useListingViewEvents('BUS', id)
  return <BusDetailPage id={id ?? ''} />
}
