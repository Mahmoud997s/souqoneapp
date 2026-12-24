import React, { useMemo } from 'react'
import { useRouter } from 'expo-router'
import { useCarDetail } from '../../../hooks/listing-detail/useCarDetail'
import { useListingOwnerStatusActions } from '../../../hooks/listing-detail/useListingOwnerStatusActions'
import { startEdit } from '../../../navigation/listingRoutes'
import { DetailScreen } from '../components/DetailScreen'
import { CAR_BROWSE_ROUTE, carContent } from '../model/sections/carContent'

export function CarDetailPage({ id }: { id: string }) {
  const router = useRouter()
  const read = useCarDetail(id)
  const { vm, raw } = read
  const { actions, busyAction, run } = useListingOwnerStatusActions('car', vm)
  const content = useMemo(() => (vm && raw ? carContent(vm, raw) : null), [vm, raw])
  const edit = (step?: 'images') => {
    if (raw) router.push(startEdit('LISTING', raw, step))
  }
  return (
    <DetailScreen
      id={id}
      read={read}
      content={content}
      owner={{ actions, busyAction, run, edit }}
      section="car"
      browseRoute={CAR_BROWSE_ROUTE}
      browseLabel="تصفح السيارات"
    />
  )
}
