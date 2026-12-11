import fs from 'fs'
import path from 'path'
import React from 'react'
import { capture, capturedCalls, noop } from '../helpers/cardContractCapture'
import { MyListingOwnerCard } from '../../components/profile/my-listings/MyListingOwnerCard'
import { PartCard } from '../../components/parts/PartCard'
import { normalizeAndMerge } from '../../utils/normalizeAndMerge'
import { mapPartToCard } from '../../utils/mappers'
import { getListingLocationText } from '../../utils/listingLocation'
import type { MyListingItem } from '../../types/my-listings.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

/**
 * "إعلاناتي" used to hand PartCard the raw part row, while every other screen hands it the
 * mapped item. Now the owner card passes `item.mapped` like it does for every other card, so
 * a part looks the same in my listings as in search and browse.
 */
const partRow = {
  id: 'p1',
  title: 'عنوان الإعلان',
  partName: 'فلتر زيت',
  partCategory: 'ENGINE',
  condition: 'NEW',
  price: 1250,
  currency: 'OMR',
  isPriceNegotiable: true,
  governorate: 'OM_MUS',
  status: 'SOLD',
  seller: { id: 'u1', username: 's', displayName: 'بائع', isVerified: true },
  images: [{ id: 'i0', url: 'https://img.test/0.jpg', order: 0 }],
  createdAt: '2026-12-05T10:00:00Z',
}

function myListingsPart(): MyListingItem {
  const [item] = normalizeAndMerge({ parts: [partRow] })
  return item
}

function ownerCard(item: MyListingItem) {
  return (
    <MyListingOwnerCard
      item={item}
      onView={noop}
      onEdit={noop}
      onDelete={noop}
      isEditSupported
    />
  )
}

async function propsOf(element: React.ReactElement): Promise<Record<string, unknown>> {
  return (await capture(element)).props as Record<string, unknown>
}

describe('إعلاناتي part card takes the mapped item', () => {
  it('hands PartCard the mapped item, not the raw row', async () => {
    const item = myListingsPart()
    await capture(ownerCard(item))
    const passed = capturedCalls[capturedCalls.length - 1].item as Record<string, unknown>
    expect(passed).toBe(item.mapped)
    expect(passed).not.toBe(partRow)
    expect(passed.raw).toBe(partRow)
  })

  it('shows the part name as the title, like search and browse', async () => {
    const props = await propsOf(ownerCard(myListingsPart()))
    expect(props.title).toBe('فلتر زيت')
    expect(String(props.shareMessage)).toContain('سوق ون: فلتر زيت\n')
  })

  it('renders exactly what search renders for the same part', async () => {
    const mine = await propsOf(ownerCard(myListingsPart()))
    const search = await propsOf(<PartCard onPress={noop} item={mapPartToCard(partRow)} />)
    const strip = (p: Record<string, unknown>) => {
      const { ownerActions: _o, onPress: _p, fullWidth: _f, maxChips: _m, disableImageSwipe: _d, imageHeight: _h, compactBody: _c, glassSupport: _g, ...rest } = p
      return rest
    }
    expect(strip(mine)).toEqual(strip(search))
  })

  it('keeps price, status, location and photos as before', async () => {
    const props = await propsOf(ownerCard(myListingsPart()))
    expect(props.priceLabel).toBe('1,250 ر.ع')
    expect(props.isPriceNegotiable).toBe(true)
    expect(props.status).toBe('SOLD')
    expect(getListingLocationText(capturedCalls[capturedCalls.length - 1].item as never)).toBe(mapPartToCard(partRow).governorate)
    expect(getListingLocationText(capturedCalls[capturedCalls.length - 1].item as never)).toBeTruthy()
    expect(props.displayImages).toEqual(['https://img.test/0.jpg'])
    expect(props.isSellerVerified).toBe(true)
    expect(props.favoriteType).toBe('SPARE_PART')
  })

  it('no owner card passes a raw row to a card', () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, '../../components/profile/my-listings/MyListingOwnerCard.tsx'),
      'utf8',
    )
    expect(src).not.toMatch(/item=\{item\.raw/)
  })
})
