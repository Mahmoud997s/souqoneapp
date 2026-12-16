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
import { cardImagePill } from '../../components/ui/listingCardBadges'
import type { ListingCardBadge } from '../../components/ui/ListingCardBase'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

type Row = Record<string, unknown>

const car = (o: Row): Row => ({
  id: 'c1', title: 'كيا', price: 0, dailyPrice: 15, currency: 'OMR', dealType: 'RENTAL', images: [], ...o,
})
const bus = (o: Row): Row => ({
  id: 'b1', title: 'حافلة', price: 0, dailyPrice: 40, currency: 'OMR', dealType: 'RENTAL', images: [], ...o,
})
const equipment = (o: Row): Row => ({
  id: 'e1', title: 'حفارة', price: 0, dailyPrice: 90, currency: 'OMR', dealType: 'RENTAL', images: [], ...o,
})

/** The driver mark is a pill on the photo again (his pick on Dec 11): never in the spec pill row. */
async function badgeKeys(element: React.ReactElement): Promise<string[]> {
  const { props } = await capture(element)
  return ((props as { badges?: { key: string }[] }).badges ?? []).map((b) => b.key)
}

async function pillKeys(element: React.ReactElement): Promise<string[]> {
  const { props } = await capture(element)
  return ((props as { pills?: { key: string }[] }).pills ?? []).map((p) => p.key)
}

describe('driver badge on mapped cards', () => {
  it('the driver mark is a soft pill on the photo, after the other photo pills, and not in the pill row', async () => {
    const carItem = mapListingToCard(car({ withDriver: true }))
    const busItem = mapBusToCard(bus({ withDriver: true }))
    const equipItem = mapEquipmentToCard(equipment({ withOperator: true }))
    for (const element of [
      <CarCard key="car" item={carItem} onPress={noop} />,
      <BusCard key="bus" item={busItem} onPress={noop} />,
      <EquipCard key="equipment" item={equipItem} onPress={noop} />,
    ]) {
      const { props } = await capture(element)
      const badges = (props as { badges?: ListingCardBadge[] }).badges ?? []
      const driver = badges.find((b) => b.key === 'driver')
      expect(driver).toEqual(cardImagePill('driver', driver?.label ?? '', 'soft'))
      expect(badges.map((b) => b.key)).toEqual(['rental', 'driver'])
      expect(await pillKeys(element)).not.toContain('driver')
    }
    expect((await capture(<CarCard item={carItem} onPress={noop} />)).props).toMatchObject({
      badges: [expect.anything(), expect.objectContaining({ label: 'مع سائق' })],
    })
    expect((await capture(<EquipCard item={equipItem} onPress={noop} />)).props).toMatchObject({
      badges: [expect.anything(), expect.objectContaining({ label: 'مع سائق/مشغل' })],
    })
  })

  it('a bus sold with an operating contract shows that on the photo', async () => {
    const item = mapBusToCard(bus({ dealType: 'SALE', hasContract: true, price: 19000, condition: 'USED' }))
    const { props } = await capture(<BusCard item={item} onPress={noop} />)
    const badges = (props as { badges?: ListingCardBadge[] }).badges ?? []
    expect(badges.map((b) => b.key)).toContain('contract')
    expect(badges.find((b) => b.key === 'contract')).toEqual(cardImagePill('contract', 'بيع مع عقد تشغيل', 'soft'))
    expect(await pillKeys(<BusCard item={item} onPress={noop} />)).not.toContain('contract')
  })

  it('a bus sold with a contract keeps its own condition badge (USED, NEW, or none)', async () => {
    const usedBadges = await badgeKeys(
      <BusCard item={mapBusToCard(bus({ dealType: 'SALE', hasContract: true, price: 19000, condition: 'USED' }))} onPress={noop} />,
    )
    expect(usedBadges).toContain('used')
    expect(usedBadges).toContain('contract')
    expect(usedBadges).not.toContain('new')

    const newBadges = await badgeKeys(
      <BusCard item={mapBusToCard(bus({ dealType: 'SALE', hasContract: true, price: 19000, condition: 'NEW' }))} onPress={noop} />,
    )
    expect(newBadges).toContain('new')
    expect(newBadges).toContain('contract')
    expect(newBadges).not.toContain('used')

    const noCondBadges = await badgeKeys(
      <BusCard item={mapBusToCard(bus({ dealType: 'SALE', hasContract: true, price: 19000 }))} onPress={noop} />,
    )
    expect(noCondBadges).toContain('contract')
    expect(noCondBadges).not.toContain('new')
    expect(noCondBadges).not.toContain('used')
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
    const item = mapListingToCard(car({ dealType: 'SALE', price: 5000, withDriver: true }))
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
