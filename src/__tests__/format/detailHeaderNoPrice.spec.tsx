/**
 * Cleanup plan M4: a car, bus or part with no price showed "0 ر.ع" at the top of its
 * detail page. ListingHeaderBlock (cars, buses, parts) always drew the number badge, even
 * at 0, while EquipmentHeaderBlock already shows PRICE_ON_REQUEST ("تواصل للسعر").
 * The car and bus detail mappers also built "0 ر.ع" as the full price label.
 */
import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { ListingHeaderBlock } from '../../components/listing-detail/ListingHeaderBlock'
import { mapCarDetail } from '../../utils/listing-detail/mapCarDetail'
import { makeCarDetail, makeBusDetail } from '../helpers/typedFixtures'
import type { CarDetailApi } from '../../types/carDetailApi.types'
import type { BusDetailApi } from '../../types/busDetailApi.types'
import { mapBusDetail } from '../../utils/listing-detail/mapBusDetail'
import { mapPartDetailViewModel } from '../../screens/parts/mappers/partDetailViewModel'
import { PRICE_ON_REQUEST } from '../../utils/numberFormat'
import type { PriceView } from '../../types/listingDetail.types'

jest.mock('expo-blur', () => ({ BlurView: ({ children }: { children: React.ReactNode }) => <>{children}</> }))

const carPrice = (o: Record<string, unknown>) =>
  mapCarDetail(JSON.parse(JSON.stringify({ ...makeCarDetail(), ...o }))).price
const busPrice = (o: Partial<BusDetailApi>) =>
  mapBusDetail(makeBusDetail(o), { isAuthenticated: true }).price
const partPrice = (o: Record<string, unknown>) => mapPartDetailViewModel({ id: 'p1', title: 'x', ...o }).price

async function header(price: PriceView) {
  await render(<ListingHeaderBlock title="x" kindLabel="للبيع" price={price} postedAtLabel="اليوم" />)
}

describe('detail header with no price (cars, buses, parts)', () => {
  it.each([
    ['car', carPrice({ price: null, dealType: 'SALE' })],
    ['car with price 0', carPrice({ price: 0, dealType: 'SALE' })],
    ['bus', busPrice({ price: null, dealType: 'SALE' })],
    ['part', partPrice({ price: null })],
  ])('%s shows تواصل للسعر, not 0', async (_name, price) => {
    await header(price)
    expect(screen.getByText(PRICE_ON_REQUEST)).toBeTruthy()
    expect(screen.queryByText('0')).toBeNull()
  })

  it('a negotiable listing with no price does not say قابل للتفاوض', async () => {
    await header(carPrice({ price: null, dealType: 'SALE', isPriceNegotiable: true }))
    expect(screen.queryByText('قابل للتفاوض')).toBeNull()
    expect(screen.getByText(PRICE_ON_REQUEST)).toBeTruthy()
  })

  it('a real price still shows the number, and negotiable still shows', async () => {
    await header(carPrice({ price: 5000, dealType: 'SALE', isPriceNegotiable: true }))
    expect(screen.getByText('5,000')).toBeTruthy()
    expect(screen.getByText('قابل للتفاوض')).toBeTruthy()
    expect(screen.queryByText(PRICE_ON_REQUEST)).toBeNull()
  })
})

describe('car and bus detail mappers with no price', () => {
  it.each([
    ['car sale', carPrice({ price: null, dealType: 'SALE' })],
    ['car rental with no rates', carPrice({ price: null, dealType: 'RENTAL' })],
    ['bus sale', busPrice({ price: null, dealType: 'SALE' })],
  ])('%s: the full label is تواصل للسعر', (_name, price) => {
    expect(price.amount).toBe(0)
    expect(price.fullPriceLabel).toBe(PRICE_ON_REQUEST)
  })

  it('a car with a price keeps its label', () => {
    expect(carPrice({ price: 5000, dealType: 'SALE', currency: 'OMR' }).fullPriceLabel).toBe('5,000 ر.ع')
  })

  it('a car rental with a daily rate keeps the daily label', () => {
    expect(carPrice({ price: 0, dealType: 'RENTAL', dailyPrice: 15, currency: 'OMR' }).fullPriceLabel).toBe('15 ر.ع / يوم')
  })
})
