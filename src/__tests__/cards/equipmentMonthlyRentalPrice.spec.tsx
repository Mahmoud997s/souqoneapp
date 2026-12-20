/**
 * An equipment rental that has only a monthly price. The raw row (search) already shows
 * "450 ر.ع / شهر"; mapped equipment cards (home, equipment browse, my listings, public profile)
 * must show the same, not "تواصل للسعر". Same rule as `mapListingToCard` for cars.
 */
import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { makeUnifiedCardItem } from '../helpers/typedFixtures'
import { EquipCard } from '../../components/cards/EquipCard'
import { mapEquipmentToCard } from '../../utils/mappers'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

type Row = Record<string, unknown>

const rental = (o: Row): Row => ({
  id: 'e1', title: 'حفار كاتربيلر', price: 0, currency: 'OMR', dealType: 'RENTAL', images: [], ...o,
})

async function priceLabel(item: UnifiedCardItem | Row): Promise<string> {
  const { props } = await capture(<EquipCard item={makeUnifiedCardItem(item)} onPress={noop} />)
  return (props as { priceLabel: string }).priceLabel
}

describe('equipment rental with a monthly price only', () => {
  it('the mapper keeps the monthly price', () => {
    const card = mapEquipmentToCard(rental({ dailyPrice: null, monthlyPrice: 450 }))
    expect(card.price).toBe(450)
    expect(card.priceLabel).toBe('شهر')
    expect(card.priceText).toBeUndefined()
  })

  it('a mapped card shows the same price as the raw row', async () => {
    const row = rental({ dailyPrice: null, monthlyPrice: '450' })
    expect(await priceLabel(row)).toBe('450 ر.ع / شهر')
    expect(await priceLabel(mapEquipmentToCard(row))).toBe('450 ر.ع / شهر')
  })

  it('the legacy RENTAL type reads the monthly price too', () => {
    const card = mapEquipmentToCard(rental({ dealType: 'RENTAL', monthlyPrice: 450 }))
    expect(card.price).toBe(450)
    expect(card.priceLabel).toBe('شهر')
  })

  it('the daily price still wins when both are set', async () => {
    const row = rental({ dailyPrice: 25, monthlyPrice: 450 })
    expect(mapEquipmentToCard(row).priceLabel).toBe('يوم')
    expect(await priceLabel(mapEquipmentToCard(row))).toBe('25 ر.ع / يوم')
  })

  it('daily and monthly prices take precedence over main price for RENTAL', () => {
    const card = mapEquipmentToCard(rental({ price: 30, dailyPrice: 25, monthlyPrice: 450 }))
    expect(card.price).toBe(25)
    expect(card.priceLabel).toBe('يوم')
  })

  it('a sale never reads the monthly price', () => {
    const card = mapEquipmentToCard(rental({ dealType: 'SALE', monthlyPrice: 450 }))
    expect(card.price).toBeUndefined()
    expect(card.priceText).toBe('تواصل للسعر')
  })

  it('a wanted request keeps its budget and ignores the monthly price', () => {
    const card = mapEquipmentToCard(rental({ dealType: 'WANTED', monthlyPrice: 450 }))
    expect(card.priceLabel).toBeUndefined()
    expect(card.price).toBeUndefined()
  })
})
