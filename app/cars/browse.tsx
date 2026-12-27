import React from 'react'
import { BrowsePage } from '../../src/features/browse/components/BrowsePage'
import { CARS } from '../../src/features/browse/sections/cars/carsSection'

export default function CarsBrowseRoute() {
  return <BrowsePage section={CARS} />
}
