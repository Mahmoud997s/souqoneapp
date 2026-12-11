import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { PriceBadge } from '../../components/ui/PriceBadge'
import { ListingBanner } from '../../components/chat/ListingBanner'
import { formatServicePrice } from '../../screens/services/utils/serviceFormatters'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'Light' },
}))

/**
 * Cleanup plan F2b (number format): the chat banner, the price badge on the car, bus and
 * equipment pages, and the service page write the number with the one price function
 * (formatNumberWestern / formatPriceAmount), never with their own toLocaleString call.
 * A toLocaleString() with no locale follows the phone's language and can show Arabic digits.
 */
const ROOT = path.resolve(__dirname, '../../..')
const FILES = [
  'src/components/chat/ListingBanner.tsx',
  'src/components/ui/PriceBadge.tsx',
  'src/screens/services/utils/serviceFormatters.ts',
]

describe('price numbers use the one price function (F2b)', () => {
  it.each(FILES)('%s has no toLocaleString of its own', (rel) => {
    expect(fs.readFileSync(path.join(ROOT, rel), 'utf8')).not.toMatch(/toLocaleString/)
  })

  it('service price text stays the same', () => {
    expect(formatServicePrice(1500, null, null).amountLabel).toBe('1,500 ر.ع')
    const range = formatServicePrice(1500, 2500, null)
    expect(range.formattedRange).toBe('1,500 - 2,500 ر.ع')
    expect(range.fromLabel).toBe('1,500 ر.ع')
    expect(range.toLabel).toBe('2,500 ر.ع')
    expect(formatServicePrice(null, null, 80).amountLabel).toBe('80 ر.ع')
  })

  it('price badge writes a number with Western digits and separators', async () => {
    await render(<PriceBadge price={4500} />)
    expect(screen.getByText('4,500')).toBeTruthy()
  })

  it('chat banner price text stays the same', async () => {
    await render(
      <ListingBanner
        listing={{ id: 'l1', title: 'تويوتا', price: 12000, currency: 'OMR', listingType: 'RENTAL' }}
        entityType="LISTING"
        onPress={jest.fn()}
      />
    )
    expect(screen.getByText('12,000 ر.ع / يوم')).toBeTruthy()
  })
})
