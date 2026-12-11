/**
 * Stage 1c: car search hits go through `mapListingToCard`, like every other vertical.
 *
 * The cards must look exactly as they did when the raw hit was passed straight through:
 * for each document shape below, the props CarCard hands to ListingCardBase (and what
 * ListingCardBase derives from `item` itself) are compared raw vs mapped.
 */
import React from 'react'
import { capture, capturedCalls, noop } from '../helpers/cardContractCapture'
import { CarCard } from '../../components/cars/CarCard'
import { mapListingToCard } from '../../utils/mappers'
import { resolveListingLocation } from '../../utils/listingLocation'
import { favoriteTypeForCard } from '../../features/favorites/favoriteEntityTypes'
import { formatDate } from '../../utils/format'
import { buildListingShareUrl } from '../../navigation/listingRoutes'
import { SEARCH_TYPES } from '../../screens/search/searchTypes'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

type Row = Record<string, unknown>

/** What ListingCardBase reads from `item` on its own (not from props). */
function baseDerivations() {
  const props = capturedCalls[capturedCalls.length - 1] ?? {}
  const item = props.item as Row
  const raw = item?.raw as Row | undefined
  const shown = (props.displayImages as string[] | undefined) ?? []
  const itemCount = item?._count as Row | undefined
  const rawCount = raw?._count as Row | undefined
  return {
    location: (props.location !== undefined ? props.location : resolveListingLocation(item)) ?? null,
    status: (props.status as string) || (item?.status as string) || 'ACTIVE',
    favoriteType: favoriteTypeForCard(item, props.favoriteType as string | undefined),
    share:
      (props.shareMessage as string | undefined) ||
      buildListingShareUrl((props.favoriteType as string | undefined) ?? (item?.category as string | undefined), item?.id as string),
    imageCount:
      props.imageCount === null
        ? null
        : (props.imageCount as number | undefined) ??
          (item?.imageCount as number | undefined) ??
          (raw?.imageCount as number | undefined) ??
          (itemCount?.images as number | undefined) ??
          (rawCount?.images as number | undefined) ??
          (shown.length > 0 ? shown.length : null),
    targetId: (item?.id as string) || (raw?.id as string),
    isFavorite: Boolean(item?.isFavorite),
    date: item?.createdAt ? formatDate(item.createdAt as string) : null,
  }
}

async function cardFor(item: Row) {
  const captured = await capture(<CarCard onPress={noop} fullWidth maxChips={3} item={item as never} />)
  return { ...captured, base: baseDerivations() }
}

// Live production response, GET /api/v1/search?entityType=listings&page=1&limit=2 (2026-12-11).
// Kept as returned, except the long descriptions are cut; cards do not show the description.
const PROD_CAMRY: Row = {
  id: 'cmxhzo98b00anmh306h502i7j', title: 'نزييييفه', description: 'لا تفوت الفرصه', make: 'Toyota',
  model: 'Camry', slug: 'toyota-camry-2025-mxhzo974', year: 2025, price: 258000, currency: 'OMR',
  mileage: 2580000, fuelType: 'PETROL', transmission: 'AUTOMATIC', condition: 'USED', listingType: 'SALE',
  governorateId: 6, wilayaId: 37, isPremium: false, status: 'ACTIVE', viewCount: 0,
  imageUrl: 'https://res.cloudinary.com/souqone/image/upload/v1796933269/carone/listings/ezmpvfxb0laowfucxyin.jpg',
  createdAt: 1796933270459, dailyPrice: null, monthlyPrice: null, isPriceNegotiable: true, withDriver: false,
  governorateRef: { id: 6, nameAr: 'شمال الباطنة' }, wilayaRef: { id: 37, nameAr: 'الخابورة' },
  images: [{ url: 'https://res.cloudinary.com/souqone/image/upload/v1796933269/carone/listings/ezmpvfxb0laowfucxyin.jpg' }],
  _count: { images: 1 }, seller: { isVerified: true },
  _formatted: { title: 'نزييييفه', description: 'لا تفوت الفرصه' }, isOwn: false, _entityType: 'listings',
}
const PROD_PORSCHE: Row = {
  id: 'cmxca6w33000mnq30va7hsmwf', title: 'Porsche 911 Classic – Stunning Custom Green Edition |',
  description: 'فرصة لعشاق التميز والسيارات الكلاسيكية!', make: 'Porsche', model: '911',
  slug: 'porsche-911-1990-porsche-911-classic-stunning-custom-green-edition-mxca6w1e', year: 1990, price: 12000,
  currency: 'OMR', mileage: 0, fuelType: 'PETROL', transmission: 'MANUAL', condition: 'NEW', listingType: 'SALE',
  governorateId: 1, wilayaId: 6, isPremium: false, status: 'ACTIVE', viewCount: 0,
  imageUrl: 'https://res.cloudinary.com/souqone/image/upload/v1796588115/carone/listings/qeutv5f7xhe22o4ykdoi.jpg',
  createdAt: 1796588138991, dailyPrice: null, monthlyPrice: null, isPriceNegotiable: true, withDriver: false,
  governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 6, nameAr: 'قريات' },
  images: [{ url: 'https://res.cloudinary.com/souqone/image/upload/v1796588115/carone/listings/qeutv5f7xhe22o4ykdoi.jpg' }],
  _count: { images: 13 }, seller: { isVerified: true },
  _formatted: { title: 'Porsche 911 Classic – Stunning Custom Green Edition |', description: 'فرصة لعشاق التميز والسيارات الكلاسيكية!' },
  isOwn: false, _entityType: 'listings',
}

// Current search document (apps/api/src/search/search-documents.ts, buildListing) with overrides.
const doc = (overrides: Row): Row => ({
  ...PROD_CAMRY, id: 's1', title: 'تويوتا كامري', year: 2020, mileage: 85000, price: 4500,
  isPriceNegotiable: false, governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 11, nameAr: 'السيب' },
  images: [{ url: 'https://img.test/0.jpg' }], imageUrl: 'https://img.test/0.jpg', _count: { images: 6 },
  ...overrides,
})

// Older document (before the backend added images, refs, seller and rental fields).
const oldDoc = (overrides: Row): Row => ({
  id: 'o1', title: 'نيسان صني', slug: 'y', description: 'd', make: 'Nissan', model: 'Sunny', year: 2019,
  price: 3000, currency: 'OMR', mileage: 120000, fuelType: 'PETROL', transmission: 'MANUAL', condition: 'USED',
  listingType: 'SALE', governorateId: 1, wilayaId: 11, isPremium: false, status: 'ACTIVE', viewCount: 0,
  imageUrl: 'https://img.test/9.jpg', createdAt: 1765000000000, _entityType: 'listings', ...overrides,
})

const SHAPES: Record<string, Row> = {
  prodCamry: PROD_CAMRY,
  prodPorsche: PROD_PORSCHE,
  sale: doc({}),
  saleNegotiable: doc({ isPriceNegotiable: true }),
  rentalDailyWithDriver: doc({ listingType: 'RENTAL', price: 0, dailyPrice: 15, monthlyPrice: 300, withDriver: true }),
  rentalMonthlyOnly: doc({ listingType: 'RENTAL', price: 0, monthlyPrice: 320 }),
  rentalPriceAndDaily: doc({ listingType: 'RENTAL', price: 20, dailyPrice: 18 }),
  wanted: doc({ listingType: 'WANTED', price: 0 }),
  noImages: doc({ images: [], imageUrl: null, _count: { images: 0 } }),
  noPrice: doc({ price: 0 }),
  usd: doc({ currency: 'USD' }),
  noLocationRefs: doc({ governorateRef: null, wilayaRef: null }),
  governorateOnly: doc({ wilayaRef: null }),
  sold: doc({ status: 'SOLD' }),
  premium: doc({ isPremium: true }),
  nullSpecs: doc({ make: null, model: null, year: null, mileage: null, transmission: null, condition: null }),
  missingOptionalFields: doc({
    images: undefined, _count: undefined, seller: undefined, isOwn: undefined,
    governorateRef: undefined, wilayaRef: undefined, withDriver: undefined, createdAt: undefined,
  }),
  oldSale: oldDoc({}),
  oldRental: oldDoc({ listingType: 'RENTAL', price: 0 }),
  oldNoImage: oldDoc({ imageUrl: null }),
}

describe('Stage 1c: car search hits through mapListingToCard', () => {
  it('maps a car hit with the browse mapper, keeping the hit as raw', () => {
    const mapped = SEARCH_TYPES.listings.mapHit(PROD_CAMRY)
    expect(mapped).toEqual(mapListingToCard(PROD_CAMRY))
    expect(mapped.raw).toBe(PROD_CAMRY)
    expect(mapped.id).toBe(PROD_CAMRY.id)
  })

  it.each(Object.keys(SHAPES))('%s: the card looks the same raw and mapped', async (name) => {
    const hit = SHAPES[name]
    const before = await cardFor(hit)
    const after = await cardFor(SEARCH_TYPES.listings.mapHit(hit) as unknown as Row)
    expect(after).toEqual(before)
  })

  it('shows no seller name on search cards', async () => {
    const mapped = SEARCH_TYPES.listings.mapHit(PROD_PORSCHE)
    expect(mapped.sellerName).toBeUndefined()
    const { props } = await cardFor(mapped as unknown as Row)
    expect(JSON.stringify(props)).not.toContain('sellerName')
  })
})
