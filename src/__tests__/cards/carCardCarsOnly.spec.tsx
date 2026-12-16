import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { makeUnifiedCardItem } from '../helpers/typedFixtures'
import { CarCard } from '../../components/cars/CarCard'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

type Props = { pills?: Array<{ key: string }>; badges?: Array<{ key: string }> }

async function keys(item: Partial<UnifiedCardItem>) {
  const { props } = await capture(<CarCard item={makeUnifiedCardItem(item)} onPress={noop} fullWidth />)
  const { pills = [], badges = [] } = props as Props
  return { pills: pills.map((p) => p.key), badges: badges.map((b) => b.key) }
}

const car = {
  id: 'c1', title: 'تويوتا كامري', dealType: 'SALE', condition: 'USED',
  make: 'Toyota', model: 'Camry', year: 2020, transmission: 'AUTOMATIC', mileage: 50000,
}

/**
 * Every CarCard caller reads `/listings` (cars browse and landing, home, search, profile, "إعلاناتي");
 * equipment comes from `/equipment` and renders in EquipCard. CarCard only knows car rows.
 */
describe('CarCard renders a car as a car', () => {
  it('a car sale shows the car pills and the condition badge', async () => {
    expect(await keys(car)).toEqual({ pills: ['year', 'mileage', 'trans', 'model'], badges: ['used'] })
  })

  it('a car rental shows the rental badge', async () => {
    expect((await keys({ ...car, dealType: 'RENTAL' })).badges).toEqual(['rental'])
  })

  it('equipment-only fields do not switch CarCard to an equipment layout', async () => {
    const withEquipmentFields = { ...car, category: 'equipment', hoursUsed: 1200 }
    expect((await keys(withEquipmentFields)).pills).toEqual(['year', 'mileage', 'trans', 'model'])
  })

  it('equipment listing types are not read as car rental or sale', async () => {
    for (const dealType of ['EQUIPMENT_RENT', 'EQUIPMENT_SALE', 'EQUIPMENT_WANTED']) {
      const { pills, badges } = await keys({ ...car, dealType })
      expect(badges).toEqual([])
      expect(pills).toEqual(['year', 'mileage', 'trans', 'model'])
    }
  })
})
