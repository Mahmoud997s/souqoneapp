/**
 * Stage 1c: car search hits go through `mapListingToCard`, like every other vertical.
 *
 * The cards must look exactly as they did when the raw hit was passed straight through:
 * for each document shape below, the props CarCard hands to ListingCardBase (and what
 * ListingCardBase derives from `item` itself) are compared raw vs mapped.
 */
import React from 'react'
import { capture, capturedCalls, noop, withMappedBasics } from '../helpers/cardContractCapture'
import { makeUnifiedCardItem } from '../helpers/typedFixtures'
import { CarCard } from '../../components/cars/CarCard'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { mapListingToCard } from '../../utils/mappers'
import { getListingLocationText } from '../../utils/listingLocation'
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
  const shown = (props.displayImages as string[] | undefined) ?? []
  return {
    location: (props.location !== undefined ? props.location : getListingLocationText(item)) ?? null,
    status: (props.status as string) || (item?.status as string) || 'ACTIVE',
    favoriteType: favoriteTypeForCard(item, props.favoriteType as string | undefined),
    share:
      (props.shareMessage as string | undefined) ||
      buildListingShareUrl((props.favoriteType as string | undefined) ?? (item?.category as string | undefined), item?.id as string),
    // ListingCardBase hands the count only to the photo strip, which it draws only when there are photos.
    imageCount:
      props.imageCount === null || shown.length === 0
        ? null
        : (props.imageCount as number | undefined) ??
          (item?.imageCount as number | undefined) ??
          (shown.length > 0 ? shown.length : null),
    targetId: item?.id as string,
    isFavorite: Boolean(item?.isFavorite),
    date: item?.createdAt ? formatDate(item.createdAt as string) : null,
  }
}

async function cardFor(item: UnifiedCardItem | Row) {
  const captured = await capture(<CarCard onPress={noop} fullWidth maxChips={3} item={makeUnifiedCardItem(item)} />)
  return { ...captured, base: baseDerivations() }
}

// Live production response, GET /api/v1/search?entityType=listings&page=1&limit=2 (2026-12-11).
// Kept as returned, except the long descriptions are cut; cards do not show the description.
const PROD_CAMRY: Row = {
  id: 'cmxhzo98b00anmh306h502i7j', title: 'نزييييفه', description: 'لا تفوت الفرصه', make: 'Toyota',
  model: 'Camry', slug: 'toyota-camry-2025-mxhzo974', year: 2025, price: 258000, currency: 'OMR',
  mileage: 2580000, fuelType: 'PETROL', transmission: 'AUTOMATIC', condition: 'USED', dealType: 'SALE',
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
  currency: 'OMR', mileage: 0, fuelType: 'PETROL', transmission: 'MANUAL', condition: 'NEW', dealType: 'SALE',
  governorateId: 1, wilayaId: 6, isPremium: false, status: 'ACTIVE', viewCount: 0,
  imageUrl: 'https://res.cloudinary.com/souqone/image/upload/v1796588115/carone/listings/qeutv5f7xhe22o4ykdoi.jpg',
  createdAt: 1796588138991, dailyPrice: null, monthlyPrice: null, isPriceNegotiable: true, withDriver: false,
  governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 6, nameAr: 'قريات' },
  images: [{ url: 'https://res.cloudinary.com/souqone/image/upload/v1796588115/carone/listings/qeutv5f7xhe22o4ykdoi.jpg' }],
  _count: { images: 13 }, seller: { isVerified: true },
  _formatted: { title: 'Porsche 911 Classic – Stunning Custom Green Edition |', description: 'فرصة لعشاق التميز والسيارات الكلاسيكية!' },
  isOwn: false, _entityType: 'listings',
}

// More live hits from GET /api/v1/search?entityType=listings&page=1&limit=20 (2026-12-11, 14 of 14 shown).
// These are the rental, wanted and no-image cases in production. Descriptions cut as above.
const prodHit = (overrides: Row): Row => ({
  isPremium: false, status: 'ACTIVE', currency: 'OMR', fuelType: 'PETROL', transmission: 'AUTOMATIC',
  dailyPrice: null, monthlyPrice: null, withDriver: false, isOwn: false, _entityType: 'listings',
  ...overrides,
})
const cloud = (file: string) => `https://res.cloudinary.com/souqone/image/upload/${file}`
const PROD_CAMRY_2022_NO_IMAGES = prodHit({
  id: 'cmp9cmqh30004lm0pwzvt4q90', title: 'تويوتا كامري 2022 فل مواصفات', description: 'كامري XSE فل أوبشن موديل 2022',
  make: 'Toyota', model: 'Camry', slug: 'toyota-camry-2022-2022-mp9cmqf0', year: 2022, price: 5000, mileage: 70000,
  condition: 'LIKE_NEW', dealType: 'SALE', governorateId: 6, wilayaId: 37, viewCount: 5, imageUrl: null,
  createdAt: 1778996580159, isPriceNegotiable: true,
  governorateRef: { id: 6, nameAr: 'شمال الباطنة' }, wilayaRef: { id: 37, nameAr: 'الخابورة' },
  images: [], _count: { images: 0 }, seller: { isVerified: false },
})
const PROD_CAMRY_RENTAL = prodHit({
  id: 'cmonem4cu000hps01difi2vi9', title: 'تويوتا كامري نظيف بحالة الوكالة 2025', description: 'كامري 2025 للإيجار',
  make: 'Toyota', model: 'Camry', slug: 'toyota-camry-2025-2025-monem4ct', year: 2025, price: 0, mileage: 70000,
  condition: 'USED', dealType: 'RENTAL', governorateId: 6, wilayaId: 37, viewCount: 39,
  imageUrl: cloud('v1791558862/carone/listings/qfjcjhchudecwyuiyonh.webp'), createdAt: 1777669654927,
  dailyPrice: 15, monthlyPrice: 300, isPriceNegotiable: false, withDriver: false,
  governorateRef: { id: 6, nameAr: 'شمال الباطنة' }, wilayaRef: { id: 37, nameAr: 'الخابورة' },
  images: [{ url: cloud('v1791558862/carone/listings/qfjcjhchudecwyuiyonh.webp') }], _count: { images: 4 },
  seller: { isVerified: false },
})
const PROD_AUDI_RENTAL_WITH_DRIVER = prodHit({
  id: 'cmohjrs3n001yqm01rebs4w09', title: 'Audi RS5 Sportback (2019)', description: 'سنة الصنع: 2019',
  make: 'Audi', model: 'A3', slug: 'audi-rs6-2018-audi-rs5-sportback-2019-mohjrs3m', year: 2018, price: 0, mileage: 0,
  fuelType: 'HYBRID', condition: 'NEW', dealType: 'RENTAL', governorateId: 1, wilayaId: 6, viewCount: 9,
  imageUrl: cloud('v1791558854/carone/listings/sykwerufxo60diz7robe.jpg'), createdAt: 1777315520003,
  dailyPrice: 30, monthlyPrice: 900, isPriceNegotiable: false, withDriver: true,
  governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 6, nameAr: 'قريات' },
  images: [{ url: cloud('v1791558854/carone/listings/sykwerufxo60diz7robe.jpg') }], _count: { images: 7 },
  seller: { isVerified: true },
})
const PROD_SEAT_RENTAL_WITH_DRIVER = prodHit({
  id: 'cmod6qpyg001ooi019chtrxwh', title: 'Seat Leon 2025- For Rent', description: 'سيارة سيات ليون كوبرا للايجار',
  make: 'Seat', model: 'Leon', slug: 'seat-various-2026-seat-leon-2025-for-rent-mod6qpwc', year: 2026, price: 0,
  mileage: 12000, transmission: 'MANUAL', condition: 'USED', dealType: 'RENTAL', governorateId: 1, wilayaId: 1,
  viewCount: 3, imageUrl: cloud('v1791558838/carone/listings/hagf8uwig8xgpagnqmjj.jpg'), createdAt: 1777051770782,
  dailyPrice: 50, monthlyPrice: 1200, isPriceNegotiable: false, withDriver: true,
  governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 1, nameAr: 'مسقط' },
  images: [{ url: cloud('v1791558838/carone/listings/hagf8uwig8xgpagnqmjj.jpg') }], _count: { images: 9 },
  seller: { isVerified: true },
})
const PROD_OPEL_WANTED = prodHit({
  id: 'cmod93kk40000kb01ymvvx1vh', title: 'مطوب اوبل استرا', description: 'مطلوب سيارة أوبل أسترا بحالة جيدة',
  make: 'Opel', model: 'Astra', slug: 'opel-astra-2023-mod93ki1', year: 2023, price: 20000, mileage: 120000,
  condition: 'USED', dealType: 'WANTED', governorateId: 1, wilayaId: 3, viewCount: 4,
  imageUrl: cloud('v1791558840/carone/listings/nsz9zei3skylql19bre2.jpg'), createdAt: 1777055729546,
  isPriceNegotiable: false, governorateRef: { id: 1, nameAr: 'مسقط' }, wilayaRef: { id: 3, nameAr: 'بوشر' },
  images: [{ url: cloud('v1791558840/carone/listings/nsz9zei3skylql19bre2.jpg') }], _count: { images: 9 },
  seller: { isVerified: true },
})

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
  dealType: 'SALE', governorateId: 1, wilayaId: 11, isPremium: false, status: 'ACTIVE', viewCount: 0,
  imageUrl: 'https://img.test/9.jpg', createdAt: 1765000000000, _entityType: 'listings', ...overrides,
})

const SHAPES: Record<string, Row> = {
  prodCamry: PROD_CAMRY,
  prodPorsche: PROD_PORSCHE,
  prodSaleNoImagesUnverified: PROD_CAMRY_2022_NO_IMAGES,
  prodRentalDaily: PROD_CAMRY_RENTAL,
  prodRentalWithDriverAudi: PROD_AUDI_RENTAL_WITH_DRIVER,
  prodRentalWithDriverSeat: PROD_SEAT_RENTAL_WITH_DRIVER,
  prodWanted: PROD_OPEL_WANTED,
  sale: doc({}),
  saleNegotiable: doc({ isPriceNegotiable: true }),
  rentalDailyWithDriver: doc({ dealType: 'RENTAL', price: 0, dailyPrice: 15, monthlyPrice: 300, withDriver: true }),
  rentalMonthlyOnly: doc({ dealType: 'RENTAL', price: 0, monthlyPrice: 320 }),
  rentalPriceAndDaily: doc({ dealType: 'RENTAL', price: 20, dailyPrice: 18 }),
  wanted: doc({ dealType: 'WANTED', price: 0 }),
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
  oldRental: oldDoc({ dealType: 'RENTAL', price: 0 }),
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
    const before = await cardFor(withMappedBasics(hit))
    const after = await cardFor(SEARCH_TYPES.listings.mapHit(hit))
    expect(after).toEqual(before)
  })

  it('keeps the live rental and wanted cards as they are today (driver mark, daily price label)', async () => {
    // The driver mark is the one extra glass pill now, first in the pill row (stage 4), not an image badge.
    const keys = async (hit: Row) => {
      const { props } = await cardFor(SEARCH_TYPES.listings.mapHit(hit))
      const p = props as { badges?: { key: string }[]; pills?: { key: string; glass?: boolean }[]; priceLabel?: string }
      const glassPills = (p.pills ?? []).filter((x) => x.glass).map((x) => x.key)
      return { badges: [...(p.badges ?? []).map((b) => b.key), ...glassPills], priceLabel: p.priceLabel }
    }
    expect((await keys(PROD_AUDI_RENTAL_WITH_DRIVER)).badges).toContain('driver')
    expect((await keys(PROD_SEAT_RENTAL_WITH_DRIVER)).badges).toContain('driver')
    expect((await keys(PROD_CAMRY_RENTAL)).badges).not.toContain('driver')
    expect((await keys(PROD_CAMRY_RENTAL)).priceLabel).toBe('15 ر.ع / يوم')
  })

  it('shows no seller name on search cards', async () => {
    const mapped = SEARCH_TYPES.listings.mapHit(PROD_PORSCHE)
    expect(mapped.sellerName).toBeUndefined()
    const { props } = await cardFor(mapped)
    expect(JSON.stringify(props)).not.toContain('sellerName')
  })
})
