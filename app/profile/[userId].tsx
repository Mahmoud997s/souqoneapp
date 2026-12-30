import React from 'react'
import { useLocalSearchParams } from 'expo-router'
import { SellerPage } from '../../src/features/seller/pages/SellerPage'

export default function PublicProfileScreen() {
  const { userId, autoChat } = useLocalSearchParams<{ userId: string; autoChat?: string }>()
  return <SellerPage userId={userId} autoChat={autoChat === '1'} />
}
