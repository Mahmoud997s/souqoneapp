import React from 'react'
import { BrowsePage } from '../../src/features/browse/components/BrowsePage'
import { PARTS } from '../../src/features/browse/sections/parts/partsSection'

export default function PartsBrowseRoute() {
  return <BrowsePage section={PARTS} />
}
