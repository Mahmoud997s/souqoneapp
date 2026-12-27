import React from 'react'
import { BrowsePage } from '../../src/features/browse/components/BrowsePage'
import { EQUIPMENT } from '../../src/features/browse/sections/equipment/equipmentSection'

export default function EquipmentBrowseRoute() {
  return <BrowsePage section={EQUIPMENT} />
}
