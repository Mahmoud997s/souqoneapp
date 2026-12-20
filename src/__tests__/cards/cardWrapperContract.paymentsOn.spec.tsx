/**
 * Characterization of the five listing cards when payments are enabled.
 *
 * FEATURES.PAYMENTS_ENABLED is false today, so the «مميز» (premium) badge is hidden. This spec
 * freezes what each card hands to ListingCardBase on the day the flag is switched on, so a
 * data-layer refactor cannot silently change it. Companion of cardWrapperContract.spec.tsx.
 */
import React from 'react'
import { capture, img, noop } from '../helpers/cardContractCapture'
import { makeUnifiedCardItem } from '../helpers/typedFixtures'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { PartCard } from '../../components/parts/PartCard'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))
jest.mock('../../constants/features', () => {
  const actual = jest.requireActual('../../constants/features')
  return { ...actual, FEATURES: { ...actual.FEATURES, PAYMENTS_ENABLED: true } }
})

const base = { onPress: noop, fullWidth: true }

describe('card wrapper → ListingCardBase contract with payments enabled (frozen)', () => {
  it('CarCard premium', async () => {
    const item = makeUnifiedCardItem({
      id: 'c1', title: 'مميزة', price: 8000, currency: 'OMR', dealType: 'SALE', condition: 'NEW',
      isPremium: true, images: img(1), make: 'Lexus', model: 'ES', year: 2024,
      raw: { make: 'Lexus', model: 'ES', year: 2024 },
    })
    expect(await capture(<CarCard {...base} item={item} />)).toMatchSnapshot()
  })

  it('BusCard premium', async () => {
    const item = makeUnifiedCardItem({
      id: 'b1', title: 'مميزة', price: 22000, currency: 'OMR', dealType: 'SALE', isPremium: true,
      images: img(1), make: 'Toyota', capacity: 30, raw: { make: 'Toyota', capacity: 30 },
    })
    expect(await capture(<BusCard {...base} item={item} />)).toMatchSnapshot()
  })

  it('EquipCard premium', async () => {
    const item = makeUnifiedCardItem({
      id: 'e1', title: 'مميزة', price: 18000, currency: 'OMR', dealType: 'SALE', isPremium: true,
      images: img(1), make: 'Caterpillar', raw: { make: 'Caterpillar' },
    })
    expect(await capture(<EquipCard {...base} item={item} />)).toMatchSnapshot()
  })

  it('PartCard premium', async () => {
    const item = makeUnifiedCardItem({
      id: 'p1', title: 'مميزة', price: 50, currency: 'OMR', isPremium: true, images: img(1),
      partCategory: 'BRAKES', condition: 'NEW', raw: { partCategory: 'BRAKES', condition: 'NEW' },
    })
    expect(await capture(<PartCard {...base} item={item} />)).toMatchSnapshot()
  })

  it('PartCard premium with originality badge (no condition)', async () => {
    const item = makeUnifiedCardItem({
      id: 'p2', title: 'مميزة', price: 50, currency: 'OMR', isPremium: true, images: img(1),
      partCategory: 'BODY', isOriginal: false, raw: { partCategory: 'BODY', isOriginal: false },
    })
    expect(await capture(<PartCard {...base} item={item} />)).toMatchSnapshot()
  })
})
