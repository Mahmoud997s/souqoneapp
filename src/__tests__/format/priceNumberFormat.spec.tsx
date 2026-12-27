import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { ListingBanner } from '../../components/chat/ListingBanner'
import { formatServicePrice } from '../../features/listing-detail/data/mappers/serviceFormatters'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'Light' },
}))

/**
 * Cleanup plan F2b (number format): the chat banner and the service page write the number with the one price function
 * (formatNumberWestern / formatPriceAmount), never with their own toLocaleString call.
 * A toLocaleString() with no locale follows the phone's language and can show Arabic digits.
 */
const ROOT = path.resolve(__dirname, '../../..')
const FILES = [
  'src/components/chat/ListingBanner.tsx',
  'src/features/listing-detail/data/mappers/serviceFormatters.ts',
]

describe('price numbers use the one price function (F2b)', () => {
  it.each(FILES)('%s has no toLocaleString of its own', (rel) => {
    expect(fs.readFileSync(path.join(ROOT, rel), 'utf8')).not.toMatch(/toLocaleString/)
  })

  it('service price text is written with Western digits and separators', () => {
    expect(formatServicePrice(1500, null).text).toBe('من 1,500 ر.ع')
    expect(formatServicePrice(1500, 2500).text).toBe('من 1,500 إلى 2,500 ر.ع')
  })

  it('chat banner price text stays the same', async () => {
    await render(
      <ListingBanner
        listing={{ id: 'l1', title: 'تويوتا', price: 12000, currency: 'OMR', dealType: 'RENTAL' }}
        entityType="LISTING"
        onPress={jest.fn()}
      />
    )
    expect(screen.getByText('12,000 ر.ع / يوم')).toBeTruthy()
  })
})
