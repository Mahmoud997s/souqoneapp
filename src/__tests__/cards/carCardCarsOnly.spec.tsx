import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { CarCard } from '../../components/cars/CarCard'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

type Props = { pills?: Array<{ key: string }>; badges?: Array<{ key: string }> }

async function keys(item: Record<string, unknown>) {
  const { props } = await capture(<CarCard item={item as never} onPress={noop} fullWidth />)
  const { pills = [], badges = [] } = props as Props
  return { pills: pills.map((p) => p.key), badges: badges.map((b) => b.key) }
}

const car = {
  id: 'c1', title: 'تويوتا كامري', listingType: 'SALE', condition: 'USED',
  make: 'Toyota', model: 'Camry', year: 2020, transmission: 'AUTOMATIC', mileage: 50000,
}

/**
 * Every CarCard caller reads `/listings` (cars browse and landing, home, search, profile, "إعلاناتي");
 * equipment comes from `/equipment` and renders in EquipCard. CarCard only knows car rows.
 */
describe('CarCard renders a car as a car', () => {
  it('a car sale shows the car pills and the condition badge', async () => {
    expect(await keys(car)).toEqual({ pills: ['model', 'year', 'trans', 'mileage'], badges: ['used'] })
  })

  it('a car rental shows the rental badge', async () => {
    expect((await keys({ ...car, listingType: 'RENTAL' })).badges).toEqual(['rental'])
  })

  it('equipment-only fields do not switch CarCard to an equipment layout', async () => {
    const withEquipmentFields = { ...car, category: 'equipment', hoursUsed: 1200 }
    expect((await keys(withEquipmentFields)).pills).toEqual(['model', 'year', 'trans', 'mileage'])
  })

  it('equipment listing types are not read as car rental or sale', async () => {
    for (const listingType of ['EQUIPMENT_RENT', 'EQUIPMENT_SALE', 'EQUIPMENT_WANTED']) {
      const { pills, badges } = await keys({ ...car, listingType })
      expect(badges).toEqual([])
      expect(pills).toEqual(['model', 'year', 'trans', 'mileage'])
    }
  })
})
