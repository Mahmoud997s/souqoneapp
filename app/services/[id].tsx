import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { ServiceDetailScreen } from '../../src/screens/services'
import { useListingViewEvents } from '../../src/features/home/events/useListingViewEvents'

export default function ServiceRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  useListingViewEvents('SERVICE', id)
  return <ServiceDetailScreen id={typeof id === 'string' ? id : ''} />
}
