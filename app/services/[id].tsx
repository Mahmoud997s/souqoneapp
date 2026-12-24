import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { ServiceDetailPage } from '../../src/features/listing-detail/pages/ServiceDetailPage'
import { useListingViewEvents } from '../../src/features/home/events/useListingViewEvents'

/**
 * Route: /services/[id]
 * The ad's detail route connecting to the shared detail page.
 */
export default function ServiceDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  useListingViewEvents('SERVICE', id)
  return <ServiceDetailPage id={id ?? ''} />
}
