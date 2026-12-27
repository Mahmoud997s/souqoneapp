import React from 'react'
import { BrowsePage } from '../../src/features/browse/components/BrowsePage'
import { SERVICES } from '../../src/features/browse/sections/services/servicesSection'

export default function ServicesBrowseRoute() {
  return <BrowsePage section={SERVICES} />
}
