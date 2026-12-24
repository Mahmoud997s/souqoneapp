import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { CarDetailPage } from '../../src/features/listing-detail/pages/CarDetailPage'
import { useListingViewEvents } from '../../src/features/home/events/useListingViewEvents'

/**
 * Route: /cars/[id]
 * The page of one car ad.
 */
export default function CarDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  useListingViewEvents('CAR', id)
  return <CarDetailPage id={id ?? ''} />
}
