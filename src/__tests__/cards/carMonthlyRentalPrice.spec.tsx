/**
 * A car rental that has only a monthly price. Cars browse (raw row) shows "320 ر.ع / شهر";
 * mapped cars (home, my listings, public profile) must show the same, not "تواصل للسعر".
 * Buses already read the monthly price in `mapBusToCard`.
 */
import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { makeUnifiedCardItem } from '../helpers/typedFixtures'
import { CarCard } from '../../components/cars/CarCard'
import { mapListingToCard } from '../../utils/mappers'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

type Row = Record<string, unknown>

const rental = (o: Row): Row => ({
  id: 'm1', title: 'هوندا سيتي', price: 0, currency: 'OMR', dealType: 'RENTAL', images: [], ...o,
})

async function priceLabel(item: UnifiedCardItem | Row): Promise<string> {
  const { props } = await capture(<CarCard item={makeUnifiedCardItem(item)} onPress={noop} />)
  return (props as { priceLabel: string }).priceLabel
}

describe('car rental with a monthly price only', () => {
  it('the mapper keeps the monthly price', () => {
    const card = mapListingToCard(rental({ dailyPrice: null, monthlyPrice: 320 }))
    expect(card.price).toBe(320)
    expect(card.priceLabel).toBe('شهر')
    expect(card.priceText).toBeUndefined()
  })

  it('a mapped card shows the same price as the raw row', async () => {
    const row = rental({ dailyPrice: null, monthlyPrice: '320' })
    expect(await priceLabel(row)).toBe('320 ر.ع / شهر')
    expect(await priceLabel(mapListingToCard(row))).toBe('320 ر.ع / شهر')
  })

  it('the daily price still wins when both are set', async () => {
    const row = rental({ dailyPrice: 15, monthlyPrice: 300 })
    expect(await priceLabel(mapListingToCard(row))).toBe(await priceLabel(row))
    expect(mapListingToCard(row).priceLabel).toBe('يوم')
  })

  it('daily and monthly prices take precedence over main price for RENTAL', () => {
    const card = mapListingToCard(rental({ price: 20, dailyPrice: 18, monthlyPrice: 300 }))
    expect(card.price).toBe(18)
    expect(card.priceLabel).toBe('يوم')
  })

  it('a sale never reads the monthly price', () => {
    const card = mapListingToCard(rental({ dealType: 'SALE', monthlyPrice: 300 }))
    expect(card.price).toBeUndefined()
    expect(card.priceText).toBe('تواصل للسعر')
  })
})
