import React, { useMemo } from 'react'
import { useRouter } from 'expo-router'
import { useListingOwnerStatusActions } from '../../../hooks/listing-detail/useListingOwnerStatusActions'
import { usePartDetail } from '../../../hooks/listing-detail/usePartDetail'
import { startEdit } from '../../../navigation/listingRoutes'
import { assertOwnerHasPhoneForEdit } from '../../../utils/assertOwnerHasPhoneForEdit'
import { DetailScreen } from '../components/DetailScreen'
import { PART_BROWSE_ROUTE, partContent } from '../model/sections/partContent'

export function PartDetailPage({ id }: { id: string }) {
  const router = useRouter()
  const read = usePartDetail(id)
  const { vm, raw } = read
  const { actions, busyAction, run } = useListingOwnerStatusActions('part', vm)
  const content = useMemo(() => (vm && raw ? partContent(vm, raw) : null), [vm, raw])
  const edit = (step?: 'images') => {
    // Editing the ad asks for a profile phone first. Adding the photos it was just created without does not.
    if (!raw || (!step && !assertOwnerHasPhoneForEdit())) return
    router.push(startEdit('SPARE_PART', raw, step))
  }
  return (
    <DetailScreen
      id={id}
      read={read}
      content={content}
      owner={{ actions, busyAction, run, edit }}
      section="part"
      browseRoute={PART_BROWSE_ROUTE}
      browseLabel="تصفح قطع الغيار"
    />
  )
}
