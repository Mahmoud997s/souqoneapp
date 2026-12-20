/**
 * The "مميز" badge and the listing type read, shared by the listing cards (stage 3.4).
 * Payments are disabled in the shipped app, so the cards' snapshots never show this badge;
 * here the flag is switched on to check each card still adds it, last, exactly as before.
 */
import React from 'react'
import { capture, capturedCalls, noop } from '../helpers/cardContractCapture'
import { makeUnifiedCardItem } from '../helpers/typedFixtures'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { PartCard } from '../../components/parts/PartCard'
import { premiumBadges } from '../../components/ui/listingCardBadges'
import { Colors } from '../../constants/colors'
import { CardItemLike, getCardDealType } from '../../utils/cardItemHelpers'
import { mapPartToCard } from '../../utils/mappers'

const mockFeatures = { JOBS_ENABLED: false, TRANSPORT_ENABLED: false, PAYMENTS_ENABLED: true }

jest.mock('../../constants/features', () => ({
  get FEATURES() {
    return mockFeatures
  },
}))

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

const expectedBadge = {
  key: 'premium',
  label: 'مميز',
  backgroundColor: Colors.primaryDark,
  textColor: Colors.white,
  iconName: 'star',
}

type Badge = { key: string }

function lastBadges(): Badge[] {
  const props = capturedCalls[capturedCalls.length - 1] ?? {}
  return (props.badges as Badge[] | undefined) ?? []
}

afterEach(() => {
  mockFeatures.PAYMENTS_ENABLED = true
})

describe('premiumBadges', () => {
  it('returns the badge when payments are enabled and the item is premium', () => {
    expect(premiumBadges(true)).toEqual([expectedBadge])
  })

  it('returns nothing for a non-premium item', () => {
    expect(premiumBadges(false)).toEqual([])
    expect(premiumBadges(undefined)).toEqual([])
  })

  it('returns nothing while payments are disabled', () => {
    mockFeatures.PAYMENTS_ENABLED = false
    expect(premiumBadges(true)).toEqual([])
  })
})

describe('cards add the premium badge last', () => {
  const premiumSale = makeUnifiedCardItem({
    id: 'p1',
    title: 'x',
    price: 10,
    dealType: 'SALE',
    condition: 'NEW',
    isPremium: true,
  })

  it.each([
    ['CarCard', () => capture(<CarCard item={premiumSale} onPress={noop} />)],
    ['BusCard', () => capture(<BusCard item={{ ...premiumSale, dealType: 'SALE' }} onPress={noop} />)],
    ['EquipCard', () => capture(<EquipCard item={{ ...premiumSale, dealType: 'SALE' }} onPress={noop} />)],
    ['PartCard (item flag)', () => capture(<PartCard item={premiumSale} onPress={noop} />)],
    ['PartCard (flag from the server row)', () => capture(<PartCard item={mapPartToCard({ ...premiumSale })} onPress={noop} />)],
  ])('%s', async (_name, render) => {
    await render()
    const badges = lastBadges()
    expect(badges[badges.length - 1]).toEqual(expectedBadge)
    expect(badges.filter((b) => b.key === 'premium')).toHaveLength(1)
  })

  it('a card without the flag has no premium badge', async () => {
    await capture(<CarCard item={{ ...premiumSale, isPremium: false }} onPress={noop} />)
    expect(lastBadges().some((b) => b.key === 'premium')).toBe(false)
  })
})

describe('getCardDealType', () => {
  const cases: Array<[CardItemLike, string]> = [
    [{ dealType: 'RENTAL' }, 'RENTAL'],
    [{ dealType: 'SALE' }, 'SALE'],
    [{ dealType: 'WANTED', listingType: 'SALE' }, 'WANTED'],
    [{ listingType: 'SALE' }, ''],
    [{}, ''],
  ]
  it.each(cases)('%j -> %s', (input, expected) => {
    expect(getCardDealType(input)).toBe(expected)
  })
})
