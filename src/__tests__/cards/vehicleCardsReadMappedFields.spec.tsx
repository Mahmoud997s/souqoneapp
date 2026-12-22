/**
 * The car, bus and equipment cards show what their mapper put on the flat card item.
 * They do not go back to the server row in `item.raw` for the specs or the status.
 *
 * Each case renders the mapper output twice: once as the app hands it today, and once with
 * `raw` taken away. Both must hand ListingCardBase exactly the same props.
 */
import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { mapBusToCard, mapEquipmentToCard, mapListingToCard } from '../../utils/mappers'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

const muscat = { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' }
const seller = { id: 'u1', username: 'seller_one', isVerified: true }
const apiImages = [{ id: 'i0', url: 'https://img.test/0.jpg', order: 0 }]

const carRow = {
  id: 'c1', title: '', price: 4100, currency: 'OMR', dealType: 'SALE', condition: 'USED',
  make: 'Nissan', model: 'Patrol', year: 2021, mileage: 54000, transmission: 'AUTOMATIC',
  status: 'SOLD', governorateRef: muscat, images: apiImages, seller,
}
const busRow = {
  id: 'b1', title: '', price: 15000, currency: 'OMR', dealType: 'SALE', condition: 'NEW',
  make: 'Hino', model: 'Liesse', year: 2020, mileage: 5000, capacity: 45, busType: 'COASTER',
  transmission: 'MANUAL', status: 'ARCHIVED', governorateRef: muscat, images: apiImages, user: seller,
}
const equipmentRentRow = {
  id: 'e1', title: '', price: 0, dailyPrice: 60, currency: 'OMR', dealType: 'RENTAL',
  equipmentType: 'EXCAVATOR', condition: 'GOOD', make: 'Komatsu', model: 'PC200', year: 2019,
  hoursUsed: 5200, withOperator: true, status: 'SUSPENDED', governorateRef: muscat,
  images: apiImages, user: seller,
}
const equipmentSaleRow = {
  ...equipmentRentRow, id: 'e2', price: 25000, dailyPrice: null, dealType: 'SALE',
  condition: 'LIKE_NEW', status: 'ACTIVE',
}

const withoutRaw = (item: UnifiedCardItem): UnifiedCardItem => ({ ...item, raw: undefined })

describe('vehicle cards read the mapped item, not item.raw', () => {
  it.each([
    ['CarCard', CarCard, mapListingToCard(carRow)],
    ['BusCard', BusCard, mapBusToCard(busRow)],
    ['EquipCard (rent)', EquipCard, mapEquipmentToCard(equipmentRentRow)],
    ['EquipCard (sale)', EquipCard, mapEquipmentToCard(equipmentSaleRow)],
  ] as const)('%s hands ListingCardBase the same props with and without raw', async (_name, Card, mapped) => {
    const withRaw = await capture(<Card item={mapped} onPress={noop} fullWidth />)
    const flatOnly = await capture(<Card item={withoutRaw(mapped)} onPress={noop} fullWidth />)
    expect(flatOnly).toEqual(withRaw)
  })

  it('CarCard shows the year, mileage, gearbox, model and status from the mapped item', async () => {
    const { props } = await capture(<CarCard item={withoutRaw(mapListingToCard(carRow))} onPress={noop} />)
    expect((props as { pills: { label: string }[] }).pills.map((p) => p.label)).toEqual([
      '2021', '54 ألف كم', 'أوتوماتيك', 'Patrol',
    ])
    expect((props as { status: string }).status).toBe('SOLD')
    expect((props as { title: string }).title).toBe('Nissan Patrol 2021')
  })

  it('BusCard shows the seats, year, mileage, model, condition and status from the mapped item', async () => {
    const { props } = await capture(<BusCard item={withoutRaw(mapBusToCard(busRow))} onPress={noop} />)
    const p = props as { pills: { label: string }[]; badges: { key: string }[]; status: string }
    expect(p.pills.map((x) => x.label)).toEqual(['45 مقعد', '2020', '5 ألف كم', 'Liesse'])
    expect(p.badges.map((b) => b.key)).toContain('new')
    expect(p.status).toBe('ARCHIVED')
  })

  it('BusCard shows the sale-with-contract photo pill in Arabic', async () => {
    const { props } = await capture(<BusCard item={mapBusToCard({ ...busRow, hasContract: true })} onPress={noop} />)
    const p = props as { badges: { key: string; label: string }[] }
    expect(p.badges.find((b) => b.key === 'contract')?.label).toBe('بيع مع عقد تشغيل')
  })

  it('EquipCard shows the with-operator photo badge, type, make, model, year and status from the mapped item', async () => {
    const rent = (await capture(<EquipCard item={withoutRaw(mapEquipmentToCard(equipmentRentRow))} onPress={noop} />))
      .props as { pills: { label: string }[]; badges: { key: string; label: string }[]; status: string }
    expect(rent.pills.map((x) => x.label)).toEqual(['حفار', 'Komatsu', 'PC200', '2019'])
    expect(rent.badges.find((b) => b.key === 'driver')?.label).toBe('مع سائق/مشغل')
    expect(rent.status).toBe('SUSPENDED')

    const sale = (await capture(<EquipCard item={withoutRaw(mapEquipmentToCard(equipmentSaleRow))} onPress={noop} />))
      .props as { badges: { key: string }[] }
    expect(sale.badges.map((b) => b.key)).toContain('like_new')
  })
})
