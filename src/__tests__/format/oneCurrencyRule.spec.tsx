import fs from 'fs'
import path from 'path'
import React from 'react'
import { render } from '@testing-library/react-native'
import * as numberFormat from '../../utils/numberFormat'
import { formatPriceAmount } from '../../utils/numberFormat'
import { getPartPriceLabel, getVehiclePriceLabel } from '../../utils/cardItemHelpers'
import { mapListingToCard, mapPartToCard } from '../../utils/mappers'
import { formatServicePrice } from '../../features/listing-detail/data/mappers/serviceFormatters'
import { ListingBanner } from '../../components/chat/ListingBanner'
import { mapCarDetail } from '../../features/listing-detail/data/mappers/mapCarDetail'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'Light' },
}))

/**
 * Cleanup plan F4 (currency part): one rule turns a listing's currency into the symbol shown
 * next to a price, used by the cards, the detail pages, the chat banner and the service page.
 * Missing, "OMR", "ر.ع" or "ر.ع." -> "ر.ع"; "USD" or "$" (any case) -> "$"; any other code as sent.
 */
const ROOT = path.resolve(__dirname, '../../..')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

type SymbolFn = (currency: unknown) => string
const currencySymbol = (numberFormat as unknown as { currencySymbol?: SymbolFn }).currencySymbol

describe('one currency rule (F4a)', () => {
  it('currencySymbol is exported from numberFormat', () => {
    expect(typeof currencySymbol).toBe('function')
  })

  it.each([
    [undefined, 'ر.ع'],
    [null, 'ر.ع'],
    ['', 'ر.ع'],
    ['OMR', 'ر.ع'],
    ['omr', 'ر.ع'],
    ['ر.ع', 'ر.ع'],
    ['ر.ع.', 'ر.ع'],
    ['USD', '$'],
    ['usd', '$'],
    [' USD ', '$'],
    ['$', '$'],
    ['AED', 'AED'],
  ])('currencySymbol(%p) is %p', (input, expected) => {
    expect(currencySymbol?.(input)).toBe(expected)
  })

  it('card prices follow the rule for any case and for other codes', () => {
    expect(formatPriceAmount(5000, 'usd')).toBe('5,000 $')
    expect(formatPriceAmount(5000, '$')).toBe('5,000 $')
    expect(formatPriceAmount(5000, 'AED')).toBe('5,000 AED')
    expect(formatPriceAmount(5000, 'OMR')).toBe('5,000 ر.ع')
  })

  it('car card and part card show the listing currency like the detail page does', () => {
    const car = mapListingToCard({ id: 'c1', title: 'x', price: 9000, currency: 'AED', dealType: 'SALE' }) as UnifiedCardItem
    expect(getVehiclePriceLabel(car, { isRental: false })).toBe('9,000 AED')
    const part = mapPartToCard({ id: 'p1', partName: 'x', price: 40, currency: 'AED' })
    expect(getPartPriceLabel(part)).toBe('40 AED')
    const detail = mapCarDetail({ id: 'c1', title: 'x', price: 9000, currency: 'AED', dealType: 'SALE', seller: { id: 'u1' } } as never)
    expect(detail.price.fullPriceLabel).toBe('9,000 AED')
  })

  it('the service page shows $ for USD, like the card', () => {
    expect(formatServicePrice(10, null, 'USD').text).toBe('من 10 $')
  })

  it('the chat banner shows $ for USD, like the card', async () => {
    const view = await render(
      <ListingBanner listing={{ id: 'l1', title: 'x', price: 1200, currency: 'USD' }} entityType="LISTING" onPress={jest.fn()} />,
    )
    expect(view.getByText('1,200 $')).toBeTruthy()
    await view.unmount()
  })

  it('no other file keeps its own currency rule', () => {
    const files = [
      'src/features/listing-detail/data/mappers/mapBusDetail.ts',
      'src/features/listing-detail/data/mappers/mapCarDetail.ts',
      'src/features/listing-detail/data/mappers/mapEquipmentDetail.ts',
      'src/features/listing-detail/data/mappers/mapOperatorDetail.ts',
      'src/components/chat/ListingBanner.tsx',
      'src/features/listing-detail/data/mappers/serviceFormatters.ts',
      'src/utils/cardItemHelpers.ts',
      'src/utils/format.ts',
    ]
    for (const rel of files) {
      const src = read(rel)
      expect([rel, /normalizeCurrency/.test(src)]).toEqual([rel, false])
      expect([rel, /=== 'OMR'|=== 'USD'/.test(src)]).toEqual([rel, false])
    }
    expect(read('src/utils/numberFormat.ts')).toMatch(/export function currencySymbol/)
  })
})
