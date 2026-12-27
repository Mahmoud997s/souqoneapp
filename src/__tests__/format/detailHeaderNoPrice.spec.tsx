/**
 * Cleanup plan M4: a car, bus or part with no price showed "0 ر.ع" at the top of its
 * detail page. The top of the page says PRICE_ON_REQUEST ("اسأل عن السعر") and nothing about
 * a price it does not have, and the mappers never write "0 ر.ع" as the price label.
 */
import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { SummaryBlock } from '../../features/listing-detail/components/blocks/SummaryBlock'
import { busContent } from '../../features/listing-detail/model/sections/busContent'
import { carContent } from '../../features/listing-detail/model/sections/carContent'
import { partContent } from '../../features/listing-detail/model/sections/partContent'
import type { Summary } from '../../features/listing-detail/model/detailPage.types'
import { mapCarDetail } from '../../features/listing-detail/data/mappers/mapCarDetail'
import { makeCarDetail, makeBusDetail } from '../helpers/typedFixtures'
import type { CarDetailApi } from '../../types/carDetailApi.types'
import type { BusDetailApi } from '../../types/busDetailApi.types'
import { mapBusDetail } from '../../features/listing-detail/data/mappers/mapBusDetail'
import { mapPartDetailViewModel } from '../../features/listing-detail/data/mappers/mapPartDetail'
import { PRICE_ON_REQUEST } from '../../utils/numberFormat'
import type { Part } from '../../types/listing.types'

const carPrice = (o: Partial<CarDetailApi>) =>
  mapCarDetail(makeCarDetail(o)).price
const busPrice = (o: Partial<BusDetailApi>) =>
  mapBusDetail(makeBusDetail(o), { isAuthenticated: true }).price
const car = (o: Partial<CarDetailApi>) => carContent(mapCarDetail(makeCarDetail(o)), makeCarDetail(o)).summary
const bus = (o: Partial<BusDetailApi>) =>
  busContent(mapBusDetail(makeBusDetail(o), { isAuthenticated: true }), makeBusDetail(o), new Date()).summary
const part = (o: Record<string, unknown>) => {
  const row = { id: 'p1', title: 'x', ...o }
  return partContent(mapPartDetailViewModel(row), row as unknown as Part).summary
}

async function top(summary: Summary) {
  await render(<SummaryBlock summary={summary} />)
}

describe('the top of the page with no price (cars, buses, parts)', () => {
  it.each([
    ['car', car({ price: null, dealType: 'SALE' })],
    ['car with price 0', car({ price: 0, dealType: 'SALE' })],
    ['bus', bus({ price: null, dealType: 'SALE' })],
    ['part', part({ price: null })],
  ])('%s shows اسأل عن السعر, not 0', async (_name, summary) => {
    await top(summary)
    expect(screen.getByTestId('detail-price').props.children).toBe(PRICE_ON_REQUEST)
    expect(screen.queryByText('السعر المطلوب')).toBeNull()
  })

  it('a negotiable listing with no price does not say قابل للتفاوض', async () => {
    await top(car({ price: null, dealType: 'SALE', isPriceNegotiable: true }))
    expect(screen.queryByText('قابل للتفاوض')).toBeNull()
    expect(screen.getByText(PRICE_ON_REQUEST)).toBeTruthy()
  })

  it('a real price still shows the number, and negotiable still shows', async () => {
    await top(car({ price: 5000, dealType: 'SALE', currency: 'OMR', isPriceNegotiable: true }))
    expect(screen.getByText('5,000 ر.ع')).toBeTruthy()
    expect(screen.getByText('قابل للتفاوض')).toBeTruthy()
    expect(screen.queryByText(PRICE_ON_REQUEST)).toBeNull()
  })
})

describe('car and bus detail mappers with no price', () => {
  it.each([
    ['car sale', carPrice({ price: null, dealType: 'SALE' })],
    ['car rental with no rates', carPrice({ price: null, dealType: 'RENTAL' })],
    ['bus sale', busPrice({ price: null, dealType: 'SALE' })],
  ])('%s: the full label is اسأل عن السعر', (_name, price) => {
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
