import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { OperatorDetailPage } from '../../../src/features/listing-detail/pages/OperatorDetailPage'
import { useListingViewEvents } from '../../../src/features/home/events/useListingViewEvents'

/**
 * Route: /equipment/operators/[id]
 * The operator's route connecting to the shared detail page.
 */
export default function OperatorDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  useListingViewEvents('OPERATOR', id)
  return <OperatorDetailPage id={id ?? ''} />
}
