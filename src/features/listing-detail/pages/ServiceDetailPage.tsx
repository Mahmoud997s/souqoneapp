import React, { useMemo } from 'react'
import { useRouter } from 'expo-router'
import { useListingOwnerStatusActions } from '../../../hooks/listing-detail/useListingOwnerStatusActions'
import { useServiceDetail } from '../../../hooks/listing-detail/useServiceDetail'
import { startEdit } from '../../../navigation/listingRoutes'
import { assertOwnerHasPhoneForEdit } from '../../../utils/assertOwnerHasPhoneForEdit'
import { DetailScreen } from '../components/DetailScreen'
import { SERVICE_BROWSE_ROUTE, serviceContent } from '../model/sections/serviceContent'

export function ServiceDetailPage({ id }: { id: string }) {
  const router = useRouter()
  const read = useServiceDetail(id)
  const { vm, raw } = read
  const { actions, busyAction, run } = useListingOwnerStatusActions('service', vm)
  const content = useMemo(() => (vm && raw ? serviceContent(vm, raw) : null), [vm, raw])
  const edit = (step?: 'images') => {
    if (!raw) return
    // A service keeps its own contact phone, which serves in place of the profile's.
    if (!step && !raw.contactPhone?.trim() && !assertOwnerHasPhoneForEdit()) return
    router.push(startEdit('CAR_SERVICE', raw, step))
  }
  return (
    <DetailScreen
      id={id}
      read={read}
      content={content}
      owner={{ actions, busyAction, run, edit }}
      section="service"
      browseRoute={SERVICE_BROWSE_ROUTE}
      browseLabel="تصفح الخدمات"
    />
  )
}
