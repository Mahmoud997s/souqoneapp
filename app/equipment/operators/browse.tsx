import React from 'react'
import { BrowsePage } from '../../../src/features/browse/components/BrowsePage'
import { OPERATORS } from '../../../src/features/browse/sections/operators/operatorsSection'

export default function OperatorsBrowseRoute() {
  return <BrowsePage section={OPERATORS} />
}
