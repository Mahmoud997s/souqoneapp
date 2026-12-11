/**
 * The "مع سائق" badge on mapped cards (home, buses, equipment, my listings, public profile,
 * non-car search). The cards read `item.withDriver`; the mappers must fill it from the field the
 * server sends: `withDriver` for cars and buses, `withOperator` for equipment
 * (backend prisma schema: Listing.withDriver, BusListing.withDriver, EquipmentListing.withOperator).
 */
import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { mapBusToCard, mapEquipmentToCard, mapListingToCard } from '../../utils/mappers'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

type Row = Record<string, unknown>

const car = (o: Row): Row => ({
  id: 'c1', title: 'كيا', price: 0, dailyPrice: 15, currency: 'OMR', listingType: 'RENTAL', images: [], ...o,
})
const bus = (o: Row): Row => ({
  id: 'b1', title: 'حافلة', price: 0, dailyPrice: 40, currency: 'OMR', busListingType: 'BUS_RENT', images: [], ...o,
})
const equipment = (o: Row): Row => ({
  id: 'e1', title: 'حفارة', price: 0, dailyPrice: 90, currency: 'OMR', listingType: 'EQUIPMENT_RENT', images: [], ...o,
})

/** The driver mark moved from an image badge to the one extra glass pill, first in the pill row. */
async function badgeKeys(element: React.ReactElement): Promise<string[]> {
  const { props } = await capture(element)
  const { badges = [], pills = [] } = props as { badges?: { key: string }[]; pills?: { key: string; glass?: boolean }[] }
  return [...badges.map((b) => b.key), ...pills.filter((p) => p.glass).map((p) => p.key)]
}

async function firstPill(element: React.ReactElement): Promise<{ key: string; glass?: boolean } | undefined> {
  const { props } = await capture(element)
  return ((props as { pills?: { key: string; glass?: boolean }[] }).pills ?? [])[0]
}

describe('driver badge on mapped cards', () => {
  it('the driver mark is the first pill and is glass, not an image badge', async () => {
    const carItem = mapListingToCard(car({ withDriver: true }))
    expect(await firstPill(<CarCard item={carItem} onPress={noop} />)).toMatchObject({ key: 'driver', glass: true })
    const busItem = mapBusToCard(bus({ withDriver: true }))
    expect(await firstPill(<BusCard item={busItem} onPress={noop} />)).toMatchObject({ key: 'driver', glass: true })
    const equipItem = mapEquipmentToCard(equipment({ withOperator: true }))
    expect(await firstPill(<EquipCard item={equipItem} onPress={noop} />)).toMatchObject({ key: 'driver', glass: true })
    const { props } = await capture(<CarCard item={carItem} onPress={noop} />)
    expect(((props as { badges?: { key: string }[] }).badges ?? []).map((b) => b.key)).not.toContain('driver')
  })

  it('mapped car rental with a driver shows the driver badge', async () => {
    const item = mapListingToCard(car({ withDriver: true }))
    expect(await badgeKeys(<CarCard item={item} onPress={noop} />)).toContain('driver')
  })

  it('mapped bus rental with a driver shows the driver badge', async () => {
    const item = mapBusToCard(bus({ withDriver: true }))
    expect(await badgeKeys(<BusCard item={item} onPress={noop} />)).toContain('driver')
  })

  it('mapped equipment rental with an operator shows the driver badge', async () => {
    const item = mapEquipmentToCard(equipment({ withOperator: true }))
    expect(await badgeKeys(<EquipCard item={item} onPress={noop} />)).toContain('driver')
  })

  it('no badge when the server flag is false or missing', async () => {
    for (const item of [mapListingToCard(car({ withDriver: false })), mapListingToCard(car({}))]) {
      expect(await badgeKeys(<CarCard item={item} onPress={noop} />)).not.toContain('driver')
    }
    expect(await badgeKeys(<BusCard item={mapBusToCard(bus({}))} onPress={noop} />)).not.toContain('driver')
    expect(
      await badgeKeys(<EquipCard item={mapEquipmentToCard(equipment({ withOperator: false }))} onPress={noop} />),
    ).not.toContain('driver')
  })

  it('no badge on a sale, even when the flag is set', async () => {
    const item = mapListingToCard(car({ listingType: 'SALE', price: 5000, withDriver: true }))
    expect(await badgeKeys(<CarCard item={item} onPress={noop} />)).not.toContain('driver')
  })

  it('the mappers copy the flag as a strict boolean', () => {
    expect(mapListingToCard(car({ withDriver: true })).withDriver).toBe(true)
    expect(mapListingToCard(car({ withDriver: 'yes' })).withDriver).toBe(false)
    expect(mapBusToCard(bus({ withDriver: true })).withDriver).toBe(true)
    expect(mapEquipmentToCard(equipment({ withOperator: true })).withDriver).toBe(true)
    expect(mapEquipmentToCard(equipment({ withDriver: true })).withDriver).toBe(false)
  })
})
