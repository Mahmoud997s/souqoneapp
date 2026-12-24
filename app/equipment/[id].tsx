import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { EquipmentDetailPage } from '../../src/features/listing-detail/pages/EquipmentDetailPage'
import { useListingViewEvents } from '../../src/features/home/events/useListingViewEvents'

/**
 * Route: /equipment/[id]
 * The ad's detail route connecting to the shared detail page.
 */
export default function EquipmentDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  useListingViewEvents('EQUIPMENT', id)
  return <EquipmentDetailPage id={id ?? ''} />
}
