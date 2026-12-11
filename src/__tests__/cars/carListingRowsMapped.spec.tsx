/**
 * Cleanup plan step F1a: the cars landing lists and cars browse get their rows from
 * `useCarListings` / `useInfiniteCarListings`, which used to hand raw `Listing` rows to CarCard.
 * They now map every row through `mapListingToCard`, like home and every other vertical.
 *
 * 1. Both hooks return mapped cards that keep the API row as `raw`.
 * 2. CarCard looks exactly the same: for each row shape below, the props it hands to
 *    ListingCardBase (and what ListingCardBase derives from `item` itself) are compared raw vs mapped.
 * 3. One intended difference: a sale with price 0 showed "0 ر.ع" on the cars pages, while the same
 *    car on home (already mapped) showed "تواصل للسعر". The cars pages now match home.
 *
 * The rows follow GET /api/v1/listings as the backend builds it (apps/api/src/listings/
 * listings.repository.ts PUBLIC_LISTING_INCLUDE: seller, ordered images, governorateRef, wilayaRef;
 * Prisma Decimal fields serialise as strings). Titles, prices and places are the live cars seen in
 * the production search response of 2026-12-11.
 */
import React from 'react'
import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { capture, capturedCalls, noop } from '../helpers/cardContractCapture'
import { CarCard } from '../../components/cars/CarCard'
import { mapListingToCard } from '../../utils/mappers'
import { getListingLocationText } from '../../utils/listingLocation'
import { favoriteTypeForCard } from '../../features/favorites/favoriteEntityTypes'
import { formatDate } from '../../utils/format'
import { buildListingShareUrl } from '../../navigation/listingRoutes'
import { listingsApi } from '../../api/listings'
import { useCarListings, useInfiniteCarListings } from '../../hooks/useCarListings'
import type { Listing } from '../../types/listing.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

jest.mock('../../api/listings', () => ({
  listingsApi: { getAll: jest.fn() },
}))

type Row = Record<string, unknown>

const cloud = (file: string) => `https://res.cloudinary.com/souqone/image/upload/${file}`
const muscat = { id: 1, nameAr: 'مسقط', nameEn: 'Muscat', isActive: true }
const northBatinah = { id: 6, nameAr: 'شمال الباطنة', nameEn: 'North Al Batinah', isActive: true }
const wilaya = (id: number, nameAr: string, nameEn: string, governorateId: number) =>
  ({ id, nameAr, nameEn, isActive: true, governorateId })
const seller = (isVerified: boolean) => ({
  id: 'u1', username: 'seller_one', displayName: 'بائع', avatarUrl: null, isVerified,
  governorate: null, createdAt: '2026-04-01T10:00:00.000Z',
})
const images = (listingId: string, files: string[]) =>
  files.map((file, i) => ({
    id: `${listingId}-i${i}`, url: cloud(file), alt: null, order: i, isPrimary: i === 0, listingId,
    createdAt: '2026-04-20T10:00:00.000Z',
  }))

/** A GET /api/v1/listings row (Listing model + PUBLIC_LISTING_INCLUDE) with overrides. */
const row = (overrides: Row): Row => ({
  id: 'l1', title: 'تويوتا كامري', slug: 'toyota-camry', description: 'وصف', make: 'Toyota', model: 'Camry',
  trim: null, year: 2020, mileage: 85000, fuelType: 'PETROL', transmission: 'AUTOMATIC', bodyType: null,
  exteriorColor: null, interior: null, engineSize: null, horsepower: null, doors: null, seats: null,
  driveType: null, features: [], listingType: 'SALE', price: '4500', currency: 'OMR', isPriceNegotiable: false,
  dailyPrice: null, monthlyPrice: null, withDriver: false, depositAmount: null, minRentalDays: null,
  kmLimitPerDay: null, cancellationPolicy: null, deliveryAvailable: false, insuranceIncluded: false,
  whatsappEnabled: false, condition: 'USED', status: 'ACTIVE', hiddenByOwnerStatus: false, isPremium: false,
  featuredUntil: null, governorate: null, city: null, latitude: null, longitude: null, governorateId: 1,
  wilayaId: 11, viewCount: 0, sellerId: 'u1', createdAt: '2026-04-20T10:00:00.000Z',
  updatedAt: '2026-04-20T10:00:00.000Z', seller: seller(true),
  images: images('l1', ['v1/carone/listings/a.jpg', 'v1/carone/listings/b.jpg']),
  governorateRef: muscat, wilayaRef: wilaya(11, 'السيب', 'Seeb', 1),
  ...overrides,
})

const ROWS: Record<string, Row> = {
  liveSaleNegotiable: row({
    id: 'cmxhzo98b00anmh306h502i7j', title: 'نزييييفه', year: 2025, price: '258000', mileage: 2580000,
    isPriceNegotiable: true, governorateId: 6, wilayaId: 37, governorateRef: northBatinah,
    wilayaRef: wilaya(37, 'الخابورة', 'Al Khaburah', 6),
    images: images('cmxhzo98b00anmh306h502i7j', ['v1796933269/carone/listings/ezmpvfxb0laowfucxyin.jpg']),
  }),
  liveSaleNewManual: row({
    id: 'cmxca6w33000mnq30va7hsmwf', title: 'Porsche 911 Classic – Stunning Custom Green Edition |',
    make: 'Porsche', model: '911', year: 1990, price: '12000', mileage: 0, transmission: 'MANUAL',
    condition: 'NEW', isPriceNegotiable: true, wilayaId: 6, wilayaRef: wilaya(6, 'قريات', 'Quriyat', 1),
    images: images('cmxca6w33000mnq30va7hsmwf', ['v1796588115/carone/listings/qeutv5f7xhe22o4ykdoi.jpg']),
  }),
  liveSaleNoImagesUnverified: row({
    id: 'cmp9cmqh30004lm0pwzvt4q90', title: 'تويوتا كامري 2022 فل مواصفات', year: 2022, price: '5000',
    mileage: 70000, condition: 'LIKE_NEW', isPriceNegotiable: true, governorateId: 6, wilayaId: 37,
    governorateRef: northBatinah, wilayaRef: wilaya(37, 'الخابورة', 'Al Khaburah', 6), images: [],
    seller: seller(false),
  }),
  liveRentalDaily: row({
    id: 'cmonem4cu000hps01difi2vi9', title: 'تويوتا كامري نظيف بحالة الوكالة 2025', year: 2025, price: '0',
    mileage: 70000, listingType: 'RENTAL', dailyPrice: '15', monthlyPrice: '300', governorateId: 6,
    wilayaId: 37, governorateRef: northBatinah, wilayaRef: wilaya(37, 'الخابورة', 'Al Khaburah', 6),
    images: images('cmonem4cu000hps01difi2vi9', ['v1791558862/carone/listings/qfjcjhchudecwyuiyonh.webp']),
    seller: seller(false),
  }),
  liveRentalWithDriver: row({
    id: 'cmohjrs3n001yqm01rebs4w09', title: 'Audi RS5 Sportback (2019)', make: 'Audi', model: 'A3', year: 2018,
    price: '0', mileage: 0, fuelType: 'HYBRID', condition: 'NEW', listingType: 'RENTAL', dailyPrice: '30',
    monthlyPrice: '900', withDriver: true, wilayaId: 6, wilayaRef: wilaya(6, 'قريات', 'Quriyat', 1),
    images: images('cmohjrs3n001yqm01rebs4w09', ['v1791558854/carone/listings/sykwerufxo60diz7robe.jpg']),
  }),
  liveRentalWithDriverManual: row({
    id: 'cmod6qpyg001ooi019chtrxwh', title: 'Seat Leon 2025- For Rent', make: 'Seat', model: 'Leon', year: 2026,
    price: '0', mileage: 12000, transmission: 'MANUAL', listingType: 'RENTAL', dailyPrice: '50',
    monthlyPrice: '1200', withDriver: true, wilayaId: 1, wilayaRef: wilaya(1, 'مسقط', 'Muscat', 1),
    images: images('cmod6qpyg001ooi019chtrxwh', ['v1791558838/carone/listings/hagf8uwig8xgpagnqmjj.jpg']),
  }),
  liveWanted: row({
    id: 'cmod93kk40000kb01ymvvx1vh', title: 'مطوب اوبل استرا', make: 'Opel', model: 'Astra', year: 2023,
    price: '20000', mileage: 120000, listingType: 'WANTED', wilayaId: 3, wilayaRef: wilaya(3, 'بوشر', 'Bawshar', 1),
    images: images('cmod93kk40000kb01ymvvx1vh', ['v1791558840/carone/listings/nsz9zei3skylql19bre2.jpg']),
  }),
  rentalMonthlyOnly: row({ listingType: 'RENTAL', price: '0', monthlyPrice: '320' }),
  rentalPriceAndDaily: row({ listingType: 'RENTAL', price: '20', dailyPrice: '18' }),
  saleDecimalPrice: row({ price: '4500.5' }),
  saleUsd: row({ currency: 'USD', price: '9000' }),
  salePremium: row({ isPremium: true }),
  sold: row({ status: 'SOLD' }),
  noLocationRefs: row({ governorateId: null, wilayaId: null, governorateRef: null, wilayaRef: null }),
  governorateOnly: row({ wilayaId: null, wilayaRef: null }),
  legacyGovernorateText: row({
    governorateId: null, wilayaId: null, governorateRef: null, wilayaRef: null, governorate: 'مسقط', city: 'بوشر',
  }),
  noSeller: row({ seller: null }),
  manyImages: row({ images: images('l1', ['1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg', '6.jpg', '7.jpg']) }),
}

/** What ListingCardBase reads from `item` on its own (not from props). */
function baseDerivations() {
  const props = capturedCalls[capturedCalls.length - 1] ?? {}
  const item = props.item as Row
  const raw = item?.raw as Row | undefined
  const shown = (props.displayImages as string[] | undefined) ?? []
  const itemCount = item?._count as Row | undefined
  const rawCount = raw?._count as Row | undefined
  return {
    location: (props.location !== undefined ? props.location : getListingLocationText(item)) ?? null,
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

const mockedGetAll = jest.mocked(listingsApi.getAll)

let client: QueryClient

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

const apiRows = [ROWS.liveRentalWithDriver, ROWS.liveWanted]
const expected = apiRows.map((r) => mapListingToCard(r as unknown as Listing))

describe('F1a: car rows are mapped with mapListingToCard', () => {
  afterEach(() => client.clear())

  beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
    mockedGetAll.mockReset()
    mockedGetAll.mockResolvedValue({ data: { items: apiRows, meta: { total: 2, page: 1, limit: 30, totalPages: 1 } } } as never)
  })

  it('useCarListings returns mapped cards that keep the row as raw', async () => {
    const { result } = await renderHook(() => useCarListings({ listingType: 'RENTAL', limit: 10 }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(expected)
    expect(result.current.data?.[0]?.raw).toBe(apiRows[0])
  })

  it('useInfiniteCarListings returns mapped cards that keep the row as raw', async () => {
    const { result } = await renderHook(() => useInfiniteCarListings({ listingType: 'SALE' }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.pages[0]?.items).toEqual(expected)
    expect(result.current.data?.pages[0]?.items[1]?.raw).toBe(apiRows[1])
  })
})

describe('F1a: CarCard shows the same card for a mapped row as for the raw row', () => {
  it.each(Object.keys(ROWS))('%s', async (name) => {
    const raw = ROWS[name]
    const mapped = mapListingToCard(raw as unknown as Listing) as unknown as Row
    expect(await cardFor(mapped)).toEqual(await cardFor(raw))
  })
})

describe('F1a: the one intended difference', () => {
  it('a sale with price 0 shows "تواصل للسعر" like home, not "0 ر.ع"', async () => {
    const raw = row({ price: '0' })
    const before = await cardFor(raw)
    const after = await cardFor(mapListingToCard(raw as unknown as Listing) as unknown as Row)
    const beforeProps = before.props as Row
    const afterProps = after.props as Row
    expect(beforeProps.priceLabel).toBe('0 ر.ع')
    expect(afterProps.priceLabel).toBe('تواصل للسعر')
    expect(after.base.share).toContain('السعر: تواصل للسعر')
    const strip = (c: typeof before) => ({
      ...c,
      props: { ...(c.props as Row), priceLabel: null, shareMessage: null },
      base: { ...c.base, share: null },
    })
    expect(strip(after)).toEqual(strip(before))
  })
})
