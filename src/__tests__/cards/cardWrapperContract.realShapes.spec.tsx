/**
 * Characterization ("golden master") for the five listing cards, fed the data shapes the app
 * really hands them today (stage 3.0 of the card normalization work):
 *
 * - CarCard gets RAW `Listing` rows on cars browse, the cars landing list and cars search.
 * - Every card gets the output of its `map*ToCard` mapper on home, buses, equipment, my listings,
 *   the public profile and non-car search.
 * - PartCard gets the RAW part row from MyListingOwnerCard.
 *
 * Besides what each wrapper hands to ListingCardBase, it also freezes what ListingCardBase then
 * derives from `item` on its own (location fallback, status fallback, favorite type, image count
 * fallback), because the existing contract spec strips `item` and cannot see those.
 *
 * The rows below follow the client types in src/types; they were not taken from a real API
 * response. Do NOT update these snapshots with `-u` unless the change in output is intended and
 * reviewed.
 */
import React from 'react'
import { capture, capturedCalls, noop } from '../helpers/cardContractCapture'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { PartCard } from '../../components/parts/PartCard'
import { ServiceCard } from '../../components/services/ServiceCard'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'
import { resolveListingLocation } from '../../utils/listingLocation'
import { favoriteTypeForCard } from '../../features/favorites/favoriteEntityTypes'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

// PartCard reads the makes catalog through react-query; an empty catalog is the stable baseline.
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

type Row = Record<string, unknown>

const base = { onPress: noop, fullWidth: true, showChips: true }

const seller = {
  id: 'u1', username: 'seller_one', displayName: 'بائع تجريبي', avatarUrl: 'https://img.test/a.jpg',
  isVerified: true,
}
const muscat = { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' }
const seeb = { id: 11, nameAr: 'السيب', nameEn: 'Seeb' }
const apiImages = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `i${i}`, url: `https://img.test/${i}.jpg`, order: i }))

/**
 * Mirrors the fallbacks ListingCardBase applies to `item` when the wrapper leaves a prop out.
 * Kept in sync by hand with ListingCardBase.tsx; it reads the real helpers where they exist.
 */
function baseSideInputs(input: Row) {
  const props = capturedCalls[capturedCalls.length - 1] ?? {}
  const item = props.item as Row | undefined
  const raw = (item?.raw ?? undefined) as Row | undefined
  const displayImages = (props.displayImages as string[] | undefined) ?? []
  const location = props.location !== undefined ? props.location : resolveListingLocation(item)
  const itemCount = item?._count as Row | undefined
  const rawCount = raw?._count as Row | undefined
  return {
    itemIsInput: item === input,
    itemHasRaw: raw !== undefined,
    itemRawIsItself: raw === item,
    locationPropPassed: props.location !== undefined,
    resolvedLocation: location ?? '[undefined]',
    resolvedStatus: (props.status as string | undefined) || (item?.status as string | undefined) || 'ACTIVE',
    resolvedFavoriteType: favoriteTypeForCard(item, props.favoriteType as string | undefined),
    resolvedImageCount:
      props.imageCount === null
        ? null
        : (props.imageCount as number | undefined) ??
          (item?.imageCount as number | undefined) ??
          (raw?.imageCount as number | undefined) ??
          (itemCount?.images as number | undefined) ??
          (rawCount?.images as number | undefined) ??
          (displayImages.length > 0 ? displayImages.length : '[undefined]'),
    createdAt: (item?.createdAt as string | undefined) ?? '[undefined]',
  }
}

async function contract(element: React.ReactElement, input: Row) {
  const wrapper = await capture(element)
  return { ...wrapper, baseSide: baseSideInputs(input) }
}

describe('card wrapper → ListingCardBase contract, real input shapes (frozen)', () => {
  describe('CarCard with raw Listing rows (cars browse, cars landing, cars search)', () => {
    const rows: Record<string, Row> = {
      saleWithRefsAndSeller: {
        id: 'r1', title: 'تويوتا لاندكروزر', description: '', price: 12500, currency: 'OMR',
        listingType: 'SALE', condition: 'USED', governorate: 'OM_MUS', city: '', isPremium: true,
        views: 10, governorateRef: muscat, wilayaRef: seeb, user: seller, seller,
        images: apiImages(3), _count: { images: 7 }, createdAt: '2026-12-01T10:00:00Z',
        make: 'Toyota', model: 'Land Cruiser', year: 2021, mileage: 64000, transmission: 'AUTOMATIC',
        isPriceNegotiable: true, status: 'ACTIVE',
      },
      rentalStringDailyWithDriver: {
        id: 'r2', title: 'كيا للإيجار', description: '', price: 0, currency: 'OMR',
        listingType: 'RENTAL', condition: 'USED', governorate: 'مسقط', city: 'بوشر', isPremium: false,
        views: 0, user: seller, images: apiImages(1), createdAt: '2026-12-02T10:00:00Z',
        make: 'Kia', model: 'Pegas', year: 2023, dailyPrice: '15', monthlyPrice: '300', withDriver: true,
      },
      soldWithNullImage: {
        id: 'r3', title: 'نيسان صني', description: '', price: 2100, currency: 'USD',
        listingType: 'SALE', condition: 'LIKE_NEW', governorate: '', city: '', isPremium: false,
        views: 0, user: seller, images: [null, { url: 'https://img.test/9.jpg' }, { path: 'p/1.jpg' }],
        createdAt: '2026-12-03T10:00:00Z', make: 'Nissan', model: 'Sunny', year: 2018, status: 'SOLD',
      },
      wantedNoPrice: {
        id: 'r4', title: 'مطلوب سيارة', description: '', price: 0, currency: 'OMR',
        listingType: 'WANTED', condition: 'USED', governorate: 'ظفار', city: '', isPremium: false,
        views: 0, user: seller, images: [], createdAt: '2026-12-04T10:00:00Z',
      },
    }

    it.each(Object.keys(rows))('%s', async (name) => {
      const row = rows[name]
      expect(await contract(<CarCard {...base} item={row as never} />, row)).toMatchSnapshot()
    })
  })

  describe('mapper output → card (home, buses, equipment, my listings, profile, search)', () => {
    const carRow: Row = {
      id: 'm1', title: 'هيونداي إلنترا', price: 0, dailyPrice: 12, currency: 'OMR', listingType: 'RENTAL',
      condition: 'used', governorate: 'OM_MUS', city: 'مطرح', isPremium: false, seller,
      images: apiImages(2), createdAt: '2026-12-05T10:00:00Z', make: 'Hyundai', model: 'Elantra',
      year: 2022, mileage: 30000, transmission: 'AUTOMATIC', withDriver: true,
    }
    const busRentWithDriver: Row = {
      id: 'b1', title: 'باص 30 راكب', busListingType: 'BUS_RENT', busType: 'MINI_BUS', capacity: 30,
      price: 0, dailyPrice: '60', currency: 'OMR', condition: 'USED', withDriver: true, isPremium: true,
      governorateRef: muscat, user: seller, images: apiImages(2), createdAt: '2026-12-05T10:00:00Z',
    }
    const busSaleWithContract: Row = {
      id: 'b2', title: 'باص مع عقد', busListingType: 'BUS_SALE_WITH_CONTRACT', busType: 'LARGE_BUS',
      price: 18000, currency: 'OMR', condition: 'USED', year: 2019, mileage: 210000,
      governorate: 'مسقط', user: seller, images: [], createdAt: '2026-12-05T10:00:00Z',
    }
    const equipRentWithOperator: Row = {
      id: 'e1', title: '', listingType: 'EQUIPMENT_RENT', equipmentType: 'EXCAVATOR', make: 'CAT',
      model: '320', year: 2018, hoursUsed: 5400, price: 0, dailyPrice: 95, currency: 'OMR',
      condition: 'USED', withOperator: true, isPremium: false, governorateRef: muscat, wilayaRef: seeb,
      user: seller, images: apiImages(1), createdAt: '2026-12-05T10:00:00Z',
    }
    const equipWanted: Row = {
      id: 'e2', title: 'مطلوب رافعة', listingType: 'EQUIPMENT_WANTED', equipmentType: 'CRANE',
      budgetMin: 3000, budgetMax: 6000, currency: 'OMR', withOperator: false, governorate: 'OM_DHO',
      user: seller, images: [], createdAt: '2026-12-05T10:00:00Z',
    }
    const partRow: Row = {
      id: 'p1', title: 'عنوان الإعلان', partName: 'فلتر زيت', partCategory: 'ENGINE', condition: 'NEW',
      price: 8, currency: 'OMR', compatibleMakes: ['toyota'], yearFrom: 2015, yearTo: 2020,
      isPriceNegotiable: true, governorate: 'OM_MUS', seller, images: apiImages(2),
      createdAt: '2026-12-05T10:00:00Z',
    }
    const serviceRow: Row = {
      id: 's1', serviceName: 'صيانة مكيفات', title: 'عنوان', serviceType: 'MAINTENANCE',
      providerType: 'WORKSHOP', providerName: 'ورشة', price: 10, priceTo: 25, currency: 'OMR',
      isHomeService: true, governorate: 'OM_MUS', user: seller, images: apiImages(1),
      createdAt: '2026-12-05T10:00:00Z',
    }

    it('CarCard ← mapListingToCard (rental with withDriver)', async () => {
      const item = mapListingToCard(carRow) as unknown as Row
      expect(await contract(<CarCard {...base} item={item as never} />, item)).toMatchSnapshot()
    })

    it('BusCard ← mapBusToCard (BUS_RENT with withDriver)', async () => {
      const item = mapBusToCard(busRentWithDriver) as unknown as Row
      expect(await contract(<BusCard {...base} item={item as never} />, item)).toMatchSnapshot()
    })

    it('BusCard ← mapBusToCard (BUS_SALE_WITH_CONTRACT)', async () => {
      const item = mapBusToCard(busSaleWithContract) as unknown as Row
      expect(await contract(<BusCard {...base} item={item as never} />, item)).toMatchSnapshot()
    })

    it('EquipCard ← mapEquipmentToCard (EQUIPMENT_RENT with withOperator)', async () => {
      const item = mapEquipmentToCard(equipRentWithOperator) as unknown as Row
      expect(await contract(<EquipCard {...base} item={item as never} />, item)).toMatchSnapshot()
    })

    it('EquipCard ← mapEquipmentToCard (EQUIPMENT_WANTED with a budget range)', async () => {
      const item = mapEquipmentToCard(equipWanted) as unknown as Row
      expect(await contract(<EquipCard {...base} item={item as never} />, item)).toMatchSnapshot()
    })

    it('PartCard ← mapPartToCard', async () => {
      const item = mapPartToCard(partRow) as unknown as Row
      expect(await contract(<PartCard {...base} item={item as never} />, item)).toMatchSnapshot()
    })

    it('PartCard ← raw part row (MyListingOwnerCard)', async () => {
      expect(await contract(<PartCard {...base} item={partRow as never} />, partRow)).toMatchSnapshot()
    })

    it('ServiceCard ← mapServiceToCard', async () => {
      const item = mapServiceToCard(serviceRow) as unknown as Row
      expect(
        await contract(<ServiceCard onPress={noop} fullWidth item={item as never} />, item),
      ).toMatchSnapshot()
    })
  })
})
