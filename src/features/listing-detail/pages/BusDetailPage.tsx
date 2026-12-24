import React, { useMemo } from 'react'
import { useRouter } from 'expo-router'
import { useBusDetail } from '../../../hooks/listing-detail/useBusDetail'
import { useListingOwnerStatusActions } from '../../../hooks/listing-detail/useListingOwnerStatusActions'
import { editRoute } from '../../../navigation/listingRoutes'
import { DetailScreen } from '../components/DetailScreen'
import { BUS_BROWSE_ROUTE, busContent } from '../model/sections/busContent'

export function BusDetailPage({ id }: { id: string }) {
  const router = useRouter()
  const read = useBusDetail(id)
  const { vm, raw } = read
  const { actions, busyAction, run } = useListingOwnerStatusActions('bus', vm)
  const content = useMemo(() => (vm && raw ? busContent(vm, raw, new Date()) : null), [vm, raw])
  const edit = (step?: 'images') => router.push(editRoute('BUS_LISTING', id, step))
  return (
    <DetailScreen
      id={id}
      read={read}
      content={content}
      owner={{ actions, busyAction, run, edit }}
      section="bus"
      browseRoute={BUS_BROWSE_ROUTE}
      browseLabel="تصفح الحافلات"
    />
  )
}
