import React from 'react'
import { render } from '@testing-library/react-native'
import { mapEntityToBannerListing, mergeBannerListing } from '../../utils/chatEntityCard'
import { ListingBanner } from '../../components/chat/ListingBanner'

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }))

// Payload shapes copied from the mobile API types (Prisma decimals arrive as strings).
const car = { id: 'c1', title: 'تويوتا كورولا', price: '4500.000', currency: 'OMR', listingType: 'SALE', condition: 'USED', governorate: 'مسقط', year: 2019, status: 'ACTIVE', images: [{ url: 'https://x/c.jpg' }] }
const bus = { id: 'b1', title: 'حافلة كوستر', busListingType: 'BUS_RENT', price: 120, currency: 'OMR', year: 2020, governorateNameAr: 'ظفار', status: 'ACTIVE', images: ['https://x/b.jpg'] }
const equipment = { id: 'e1', title: 'حفار', listingType: 'EQUIPMENT_SALE', price: 9000, currency: 'OMR', governorateRef: { id: 1, nameAr: 'صحار' }, status: 'SOLD', images: [{ url: 'https://x/e.jpg' }] }
const part = { id: 'p1', title: 'فرامل', listingType: 'SPARE_PART_SALE', price: 35, currency: 'OMR', condition: 'REFURBISHED', governorate: 'نزوى', images: [{ url: 'https://x/p.jpg' }] }
const service = { id: 's1', title: 'غسيل', priceFrom: 5, currency: 'OMR', governorate: 'مسقط', images: [] }
const operator = { id: 'o1', title: 'مشغل', dailyRate: 40, currency: 'OMR', profileImageUrl: 'https://x/o.jpg', governorate: 'صلالة' }

describe('mapEntityToBannerListing', () => {
  it('maps every vertical with its real price', () => {
    expect(mapEntityToBannerListing('LISTING', 'c1', car)).toMatchObject({ price: 4500, listingType: 'SALE', condition: 'USED', year: 2019, governorate: 'مسقط' })
    expect(mapEntityToBannerListing('BUS_LISTING', 'b1', bus)).toMatchObject({ price: 120, listingType: 'RENTAL', governorate: 'ظفار', images: [{ url: 'https://x/b.jpg' }] })
    expect(mapEntityToBannerListing('EQUIPMENT_LISTING', 'e1', equipment)).toMatchObject({ price: 9000, listingType: 'SALE', governorate: 'صحار', status: 'SOLD' })
    expect(mapEntityToBannerListing('SPARE_PART', 'p1', part)).toMatchObject({ price: 35, listingType: 'SALE', condition: 'REFURBISHED' })
    expect(mapEntityToBannerListing('CAR_SERVICE', 's1', service)).toMatchObject({ price: 5 })
    expect(mapEntityToBannerListing('OPERATOR_LISTING', 'o1', operator)).toMatchObject({ price: 40, listingType: 'RENTAL', images: [{ url: 'https://x/o.jpg' }] })
  })

  it('never invents a price', () => {
    expect(mapEntityToBannerListing('LISTING', 'c1', { title: 'x', price: null })?.price).toBeUndefined()
    expect(mapEntityToBannerListing('LISTING', 'c1', null)).toBeNull()
  })
})

describe('mergeBannerListing', () => {
  it('fetched values win, room values fill the gaps, empty fetch does not erase', () => {
    const base = { id: 'c1', title: 'من الغرفة', images: [{ url: 'https://x/room.jpg' }] }
    const merged = mergeBannerListing(base, mapEntityToBannerListing('LISTING', 'c1', { ...car, images: [] }))
    expect(merged).toMatchObject({ title: 'تويوتا كورولا', price: 4500, images: [{ url: 'https://x/room.jpg' }] })
    expect(mergeBannerListing(base, null)).toBe(base)
    expect(mergeBannerListing(undefined, undefined)).toBeUndefined()
  })
})

describe('ListingBanner price', () => {
  const base = { id: 'c1', title: 'سيارة' }
  it('shows the fetched price', async () => {
    const { getByText } = await render(<ListingBanner listing={{ ...base, price: 4500, currency: 'OMR' }} onPress={jest.fn()} />)
    expect(getByText('4,500 ر.ع')).toBeTruthy()
  })
  it('shows the contact label only when there is truly no price', async () => {
    const { getByText } = await render(<ListingBanner listing={base} onPress={jest.fn()} />)
    expect(getByText('تواصل للسعر')).toBeTruthy()
  })
  it('shows no wrong label while the price is loading', async () => {
    const { queryByText } = await render(<ListingBanner listing={base} priceLoading onPress={jest.fn()} />)
    expect(queryByText('تواصل للسعر')).toBeNull()
  })
})
