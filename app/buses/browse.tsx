import React from 'react'
import { BrowsePage } from '../../src/features/browse/components/BrowsePage'
import { BUSES } from '../../src/features/browse/sections/buses/busesSection'

export default function BusesBrowseRoute() {
  return <BrowsePage section={BUSES} />
}
