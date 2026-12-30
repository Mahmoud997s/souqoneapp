import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { ReviewsPage } from '../../src/features/reviews/pages/ReviewsPage'

export default function ReviewsScreen() {
  const { entityId, type, revieweeId, write } = useLocalSearchParams<{
    entityId: string
    type?: string
    revieweeId?: string
    write?: string
  }>()
  return (
    <ReviewsPage entityId={entityId} type={type?.trim() || 'USER'} revieweeId={revieweeId} startWriting={write === 'true'} />
  )
}
