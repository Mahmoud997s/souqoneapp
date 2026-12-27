import React from 'react'
import { render } from '@testing-library/react-native'
import { ListingBanner } from '../../components/chat/ListingBanner'
import { mapEntityToBannerListing, mergeBannerListing } from '../../utils/chatEntityCard'
import { getServicePriceLabel } from '../../utils/cardItemHelpers'
import { mapServiceToCard } from '../../utils/mappers'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'Light' },
}))

jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) => React.createElement(Text, props, props.name),
  }
})

type Row = Record<string, unknown>

async function bannerText(entityType: string, row: Row, priceLoading?: boolean) {
  const listing = mapEntityToBannerListing(entityType, 'x1', { title: 'خدمة', ...row })
  if (!listing) throw new Error('no banner listing')
  const view = await render(
    <ListingBanner listing={listing} entityType={entityType} priceLoading={priceLoading} onPress={jest.fn()} />,
  )
  return JSON.stringify(view.toJSON())
}

/** Prisma sends Decimal columns as strings, so the grid mixes strings, numbers and nulls. */
const AMOUNTS: unknown[] = [null, 0, '0.00', 40, '50.00', '120.5']

describe('the chat banner shows a service price like the service card', () => {
  it('keeps the top price of a service', () => {
    expect(mapEntityToBannerListing('CAR_SERVICE', 's1', { priceFrom: '50.00', priceTo: '100.00' })).toMatchObject({
      price: 50,
      priceTo: 100,
    })
  })

  it('leaves the top price out for other sections', () => {
    expect(mapEntityToBannerListing('LISTING', 'l1', { price: 50, priceTo: 100 })?.priceTo).toBeUndefined()
  })

  it('keeps the fetched top price when merging with the room payload', () => {
    const merged = mergeBannerListing({ id: 's1', title: 'غسيل', price: 50 }, mapEntityToBannerListing('CAR_SERVICE', 's1', { priceFrom: 50, priceTo: 90 }))
    expect(merged?.priceTo).toBe(90)
  })

  it.each([
    [{ priceFrom: '50.00', priceTo: '100.00' }, '50 - 100 ر.ع'],
    [{ priceFrom: 50 }, 'من 50 ر.ع'],
    [{ priceFrom: 0, priceTo: '100.00' }, 'حتى 100 ر.ع'],
    [{ priceFrom: null, priceTo: 1500 }, 'حتى 1,500 ر.ع'],
    [{ priceFrom: 80, priceTo: 60 }, 'من 80 ر.ع'],
    [{ priceFrom: null, priceTo: null }, 'اسأل عن السعر'],
  ])('%j shows %s', async (row, expected) => {
    expect(await bannerText('CAR_SERVICE', row)).toContain(expected)
  })

  it('shows the same price line as the service card for every price pair', async () => {
    const mismatches: string[] = []
    for (const priceFrom of AMOUNTS) {
      for (const priceTo of AMOUNTS) {
        const row = { id: 's1', title: 'خدمة', priceFrom, priceTo }
        const cardLabel = getServicePriceLabel(mapServiceToCard(row))
        const text = await bannerText('CAR_SERVICE', row)
        if (!text.includes(JSON.stringify(cardLabel).slice(1, -1))) mismatches.push(`${JSON.stringify(row)} card: ${cardLabel}`)
      }
    }
    expect(mismatches).toEqual([])
  })

  it('does not hide a top price while the details load', async () => {
    expect(await bannerText('CAR_SERVICE', { priceFrom: 0, priceTo: 100 }, true)).toContain('حتى 100 ر.ع')
  })
})

describe('other sections keep their banner price', () => {
  it.each([
    ['LISTING', { price: 5000, dealType: 'SALE' }, '5,000 ر.ع'],
    ['LISTING', { price: 25, dealType: 'RENTAL' }, '25 ر.ع / يوم'],
    ['BUS_LISTING', { price: 0, dealType: 'SALE' }, 'اسأل عن السعر'],
    ['SPARE_PART', { price: 40, priceTo: 90 }, '40 ر.ع'],
  ])('%s %j shows %s', async (entityType, row, expected) => {
    expect(await bannerText(entityType, row)).toContain(expected)
  })

  it('shows no deal pill for CAR_SERVICE and shows the right pill for SALE, RENTAL, and WANTED', async () => {
    const serviceView = await render(
      <ListingBanner
        listing={mapEntityToBannerListing('CAR_SERVICE', 's1', { id: 's1', title: 'غسيل', priceFrom: 10, priceTo: 20 })!}
        onPress={jest.fn()}
      />
    )
    expect(serviceView.queryByTestId('chat-listing-type-pill')).toBeNull()

    for (const [dealType, label] of [
      ['SALE', 'للبيع'],
      ['RENTAL', 'للإيجار'],
      ['WANTED', 'مطلوب'],
    ] as const) {
      const view = await render(
        <ListingBanner
          listing={mapEntityToBannerListing('LISTING', 'c1', { id: 'c1', title: 'سيارة', price: 5000, dealType })!}
          onPress={jest.fn()}
        />
      )
      expect(view.getByTestId('chat-listing-type-pill')).toHaveTextContent(label)
    }
  })
})
