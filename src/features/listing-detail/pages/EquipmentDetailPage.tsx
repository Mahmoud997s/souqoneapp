import React, { useMemo } from 'react'
import { useRouter } from 'expo-router'
import { useEquipmentDetail } from '../../../hooks/listing-detail/useEquipmentDetail'
import { useListingOwnerStatusActions } from '../../../hooks/listing-detail/useListingOwnerStatusActions'
import { editRoute } from '../../../navigation/listingRoutes'
import { assertOwnerHasPhoneForEdit } from '../../../utils/assertOwnerHasPhoneForEdit'
import { DetailScreen } from '../components/DetailScreen'
import { EQUIPMENT_BROWSE_ROUTE, equipmentContent } from '../model/sections/equipmentContent'

export function EquipmentDetailPage({ id }: { id: string }) {
  const router = useRouter()
  const read = useEquipmentDetail(id)
  const { vm, raw } = read
  const { actions, busyAction, run } = useListingOwnerStatusActions('equipment', vm)
  const content = useMemo(() => (vm && raw ? equipmentContent(vm, raw) : null), [vm, raw])
  const edit = (step?: 'images') => {
    // Editing the ad asks for a profile phone first. Adding the photos it was just created without does not.
    if (!step && !assertOwnerHasPhoneForEdit()) return
    router.push(editRoute('EQUIPMENT_LISTING', id, step))
  }
  return (
    <DetailScreen
      id={id}
      read={read}
      content={content}
      owner={{ actions, busyAction, run, edit }}
      section="equipment"
      browseRoute={EQUIPMENT_BROWSE_ROUTE}
      browseLabel="تصفح المعدات"
    />
  )
}
