/**
 * Characterization ("golden master") for the five listing cards.
 *
 * Every card (CarCard, BusCard, EquipCard, PartCard, ServiceCard) is a wrapper that derives
 * price, pills, badges, images, location and flags from `item` / `item.raw` and hands the result
 * to ListingCardBase. This spec freezes WHAT each wrapper hands to ListingCardBase for a set of
 * realistic inputs, so a later refactor of the data layer can prove it lost nothing.
 *
 * Do NOT update these snapshots with `-u` unless the change in output is intended and reviewed.
 */
import React from 'react'
import { capture, img, noop } from '../helpers/cardContractCapture'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { PartCard } from '../../components/parts/PartCard'
import { ServiceCard } from '../../components/services/ServiceCard'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

// PartCard reads the makes catalog through react-query; an empty catalog is the stable baseline.
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

const base = { onPress: noop, fullWidth: true, showChips: true }

describe('card wrapper → ListingCardBase contract (frozen)', () => {
  describe('CarCard', () => {
    const cars: Record<string, Record<string, unknown>> = {
      saleFlat: {
        id: 'c1', title: 'تويوتا كامري', price: 5200, currency: 'OMR', listingType: 'SALE',
        condition: 'USED', isPremium: false, images: img(3), governorate: 'مسقط',
        raw: { make: 'Toyota', model: 'Camry', year: 2019, mileage: 85000, transmission: 'AUTOMATIC' },
        isVerified: true, isPriceNegotiable: true, createdAt: '2026-12-01T10:00:00Z',
      },
      saleNestedCar: {
        id: 'c2', title: '', price: 4100, currency: 'OMR', listingType: 'SALE', condition: 'NEW',
        images: [], raw: { car: { make: 'Nissan', model: 'Patrol', year: 2024, mileage: 0, transmission: 'MANUAL' } },
      },
      saleDetailsFallback: {
        id: 'c3', title: 'سيارة', price: 3000, currency: 'USD', listingType: 'SALE', condition: 'LIKE_NEW',
        images: img(1), raw: { details: { make: 'Kia', model: 'Rio', year: 2020, mileage: 40000, transmission: 'AUTOMATIC' } },
      },
      rentalDaily: {
        id: 'c4', title: 'للإيجار', price: 0, currency: 'OMR', listingType: 'RENTAL', withDriver: true,
        images: img(2), raw: { dailyPrice: 18, make: 'Hyundai', model: 'Accent', year: 2022 },
      },
      rentalMonthly: {
        id: 'c5', title: 'إيجار شهري', price: 0, currency: 'OMR', listingType: 'RENTAL',
        images: img(2), raw: { monthlyPrice: 320, make: 'Honda', model: 'City', year: 2021 },
      },
      rentalWithLabel: {
        id: 'c6', title: 'إيجار', price: 25, priceLabel: 'يوم', currency: 'OMR', listingType: 'RENTAL',
        images: img(2), raw: { make: 'Ford', model: 'Edge', year: 2021 },
      },
      wantedWithPriceAndBudget: {
        id: 'c15', title: 'مطلوب', price: 1, currency: 'USD', listingType: 'EQUIPMENT_WANTED', images: [],
        raw: { budgetMax: 7000, category: 'equipment' },
      },
      verifiedFromRawSeller: {
        id: 'c16', title: 'موثق', price: 100, currency: 'OMR', listingType: 'SALE', images: [],
        raw: { make: 'Kia', seller: { isVerified: true } },
      },
      noPrice: {
        id: 'c7', title: 'بدون سعر', currency: 'OMR', listingType: 'SALE', images: [], raw: {},
      },
      priceText: {
        id: 'c8', title: 'نص سعر', price: 1, priceText: 'السعر عند الاتصال', currency: 'OMR',
        listingType: 'SALE', images: img(1), raw: {},
      },
      equipmentRent: {
        id: 'c9', title: 'حفارة', price: 0, currency: 'OMR', listingType: 'EQUIPMENT_RENT',
        images: img(1), raw: { dailyPrice: 90, condition: 'USED', hoursUsed: 1200, category: 'equipment' },
      },
      equipmentWanted: {
        id: 'c10', title: 'مطلوب معدة', price: 0, currency: 'OMR', listingType: 'EQUIPMENT_WANTED',
        images: [], raw: { budgetMax: 5000, category: 'equipment' },
      },
      soldStatus: {
        id: 'c11', title: 'مباعة', price: 6000, currency: 'OMR', listingType: 'SALE', status: 'SOLD',
        images: img(1), raw: { make: 'BMW', model: 'X5', year: 2018 },
      },
      imageObjects: {
        id: 'c12', title: 'صور كائنات', price: 100, currency: 'OMR', listingType: 'SALE',
        images: [{ url: 'https://img.test/a.jpg' }, { path: 'https://img.test/b.jpg' }, {}],
        raw: {},
      },
      singleImageUrl: {
        id: 'c13', title: 'صورة واحدة', price: 100, currency: 'OMR', listingType: 'SALE',
        raw: { imageUrl: 'https://img.test/only.jpg' },
      },
      premiumVerified: {
        id: 'c14', title: 'مميز', price: 9000, currency: 'OMR', listingType: 'SALE', condition: 'USED',
        isPremium: true, isVerified: true, images: img(5), imageCount: 5, raw: { make: 'Lexus', model: 'LX', year: 2023 },
      },
    }

    it.each(Object.keys(cars))('%s', async (name) => {
      expect(await capture(<CarCard {...base} item={cars[name] as never} />)).toMatchSnapshot()
    })

    it('compact slider mode (peek)', async () => {
      expect(
        await capture(
          <CarCard {...base} compactBody disableImageSwipe maxChips={4} item={cars.saleFlat as never} />,
        ),
      ).toMatchSnapshot()
    })
  })

  describe('BusCard', () => {
    const buses: Record<string, Record<string, unknown>> = {
      saleFlat: {
        id: 'b1', title: 'تويوتا كوستر', price: 21000, currency: 'OMR', listingType: 'BUS_SALE',
        images: img(3), governorate: 'صحار', isVerified: true, createdAt: '2026-12-02T08:00:00Z',
        raw: { make: 'Toyota', year: 2018, mileage: 120000, capacity: 30, busType: 'MINIBUS', condition: 'USED', transmission: 'MANUAL' },
      },
      saleNested: {
        id: 'b2', title: '', price: 15000, currency: 'OMR', listingType: 'SALE', images: [],
        raw: { bus: { make: 'Hino', year: 2020, mileage: 5000, capacity: 45, busType: 'COACH', condition: 'NEW', transmission: 'AUTOMATIC' } },
      },
      saleDetails: {
        id: 'b3', title: 'حافلة', price: 9000, currency: 'USD', listingType: 'SALE', images: img(1),
        raw: { details: { make: 'Mitsubishi', year: 2015, mileage: 300000, capacity: 20, busType: 'VAN', condition: 'USED', transmission: 'MANUAL' } },
      },
      rentalDaily: {
        id: 'b4', title: 'إيجار حافلة', price: 0, currency: 'OMR', listingType: 'BUS_RENT', withDriver: true,
        images: img(2), raw: { dailyPrice: 60, make: 'Toyota', capacity: 14 },
      },
      rentalMonthly: {
        id: 'b5', title: 'إيجار شهري', price: 0, currency: 'OMR', listingType: 'RENTAL',
        images: img(1), raw: { monthlyPrice: 1200, make: 'Isuzu', capacity: 25 },
      },
      rentalWithLabel: {
        id: 'b6', title: 'إيجار', price: 70, priceLabel: 'يوم', currency: 'OMR', listingType: 'RENTAL',
        images: img(1), raw: { make: 'Nissan' },
      },
      saleWithOperatingContract: {
        id: 'b7', title: 'بيع مع عقد', price: 30000, currency: 'OMR', listingType: 'BUS_SALE_WITH_CONTRACT',
        images: img(1), raw: { make: 'Yutong', capacity: 50 },
      },
      verifiedFromRawUser: {
        id: 'b12', title: 'موثق', price: 100, currency: 'OMR', listingType: 'BUS_SALE', images: [],
        raw: { make: 'Toyota', user: { isVerified: true } },
      },
      noPrice: { id: 'b8', title: 'بدون سعر', currency: 'OMR', listingType: 'SALE', images: [], raw: {} },
      priceText: {
        id: 'b9', title: 'نص', price: 1, priceText: 'اتصل', currency: 'OMR', listingType: 'SALE', images: [], raw: {},
      },
      premiumSold: {
        id: 'b10', title: 'مباعة', price: 5000, currency: 'OMR', listingType: 'SALE', status: 'SOLD',
        isPremium: true, images: img(4), imageCount: 4, raw: { make: 'MAN', year: 2012, capacity: 40 },
      },
      noTitleNoMake: { id: 'b11', currency: 'OMR', listingType: 'SALE', price: 10, images: [], raw: {} },
    }

    it.each(Object.keys(buses))('%s', async (name) => {
      expect(await capture(<BusCard {...base} item={buses[name] as never} />)).toMatchSnapshot()
    })
  })

  describe('EquipCard', () => {
    const equip: Record<string, Record<string, unknown>> = {
      saleFlat: {
        id: 'e1', title: 'حفارة كاتربيلر', price: 18000, currency: 'OMR', listingType: 'EQUIPMENT_SALE',
        images: img(3), governorate: 'نزوى', isVerified: true,
        raw: { make: 'Caterpillar', model: '320D', year: 2016, condition: 'USED', hoursUsed: 8000 },
      },
      saleNested: {
        id: 'e2', title: '', price: 25000, currency: 'OMR', listingType: 'EQUIPMENT_SALE', images: [],
        raw: { car: { make: 'Komatsu', model: 'PC200', year: 2020 }, condition: 'NEW' },
      },
      saleDetails: {
        id: 'e3', title: 'معدة', price: 7000, currency: 'USD', listingType: 'EQUIPMENT_SALE', images: img(1),
        raw: { details: { make: 'JCB', model: '3CX', year: 2014, condition: 'LIKE_NEW', hoursUsed: 5000 } },
      },
      rentDaily: {
        id: 'e4', title: 'إيجار معدة', price: 0, currency: 'OMR', listingType: 'EQUIPMENT_RENT', withDriver: true,
        images: img(2), raw: { dailyPrice: 120, make: 'Volvo' },
      },
      rentMonthly: {
        id: 'e5', title: 'إيجار شهري', price: 0, currency: 'OMR', listingType: 'EQUIPMENT_RENT',
        images: img(1), raw: { monthlyPrice: 2500, make: 'Doosan' },
      },
      rentWithLabel: {
        id: 'e6', title: 'إيجار', price: 150, priceLabel: 'يوم', currency: 'OMR', listingType: 'EQUIPMENT_RENT',
        images: img(1), raw: { make: 'Hitachi' },
      },
      wantedWithPriceAndBudget: {
        id: 'e11', title: 'مطلوب', price: 1, currency: 'USD', listingType: 'EQUIPMENT_WANTED', images: [],
        raw: { budgetMax: 7000 },
      },
      priceText: {
        id: 'e12', title: 'نص', price: 1, priceText: 'اتصل', currency: 'OMR', listingType: 'EQUIPMENT_SALE', images: [], raw: {},
      },
      wantedBudget: {
        id: 'e7', title: 'مطلوب', price: 0, currency: 'OMR', listingType: 'EQUIPMENT_WANTED', images: [],
        raw: { budgetMax: 9000 },
      },
      refurbished: {
        id: 'e8', title: 'مجددة', price: 11000, currency: 'OMR', listingType: 'EQUIPMENT_SALE', images: img(1),
        raw: { make: 'Bobcat', condition: 'REFURBISHED' },
      },
      noPrice: { id: 'e9', title: 'بدون سعر', currency: 'OMR', listingType: 'EQUIPMENT_SALE', images: [], raw: {} },
      premiumArchived: {
        id: 'e10', title: 'مؤرشفة', price: 4000, currency: 'OMR', listingType: 'EQUIPMENT_SALE', status: 'ARCHIVED',
        isPremium: true, images: img(2), imageCount: 6, raw: { make: 'Liebherr', year: 2010 },
      },
    }

    it.each(Object.keys(equip))('%s', async (name) => {
      expect(await capture(<EquipCard {...base} item={equip[name] as never} />)).toMatchSnapshot()
    })
  })

  describe('PartCard', () => {
    const parts: Record<string, Record<string, unknown>> = {
      newOriginal: {
        id: 'p1', title: 'سفايف أمامية', price: 45, currency: 'OMR', images: img(2), governorate: 'مسقط',
        isVerified: true, isPriceNegotiable: true,
        raw: {
          partCategory: 'BRAKES', condition: 'NEW', isOriginal: true, partNumber: '04465-33470',
          compatibleMakes: ['Toyota'], compatibleModels: ['Camry', 'Corolla'], yearFrom: 2015, yearTo: 2020,
          hasWarranty: true, warrantyDuration: 'SIX_MONTHS', compatibleVehicleTypes: ['CAR', 'BUS'],
        },
      },
      usedCommercial: {
        id: 'p2', title: '', price: 12.5, currency: 'USD', images: [],
        raw: { partName: 'مضخة وقود', category: 'ENGINE', condition: 'USED', isOriginal: false, yearFrom: 2010 },
      },
      likeNewModelsString: {
        id: 'p3', title: 'فلتر', price: 3, currency: 'OMR', images: img(1),
        raw: { partCategory: 'FILTERS', condition: 'LIKE_NEW', compatibleModels: 'Camry, Yaris', yearTo: 2018 },
      },
      refurbished: {
        id: 'p4', title: 'علبة قير', price: 300, currency: 'OMR', images: img(1),
        raw: { partCategory: 'TRANSMISSION', condition: 'REFURBISHED' },
      },
      originalNoCondition: {
        id: 'p5', title: 'مرايا', price: 20, currency: 'OMR', images: img(1),
        raw: { partCategory: 'BODY', isOriginal: true, brand: 'Nissan' },
      },
      noPriceBrandTitle: {
        id: 'p6', price: 0, currency: 'OMR', images: [], raw: { brand: 'Kia' },
      },
      noPriceText: { id: 'p7', title: 'قطعة', price: 0, priceText: 'اسأل عن السعر', images: [], raw: {} },
      noPriceAtAll: { id: 'p8', title: 'قطعة', images: [], raw: {} },
      sellerFromRawUser: {
        id: 'p9', title: 'قطعة', price: 5, images: [], raw: { user: { isVerified: true } },
      },
      sellerFromRawSeller: {
        id: 'p10', title: 'قطعة', price: 5, images: [], raw: { seller: { isVerified: true } },
      },
      premiumSold: {
        id: 'p11', title: 'مباعة', price: 80, status: 'SOLD', isPremium: true, images: img(3), imageCount: 3,
        raw: { partCategory: 'LIGHTING', condition: 'NEW' },
      },
      flatItemNoRaw: {
        id: 'p12', title: 'مسطحة', price: 9, partCategory: 'ELECTRICAL', condition: 'USED', isOriginal: true,
        partNumber: 'X-1', yearFrom: 2000, yearTo: 2005, imageUrl: 'https://img.test/flat.jpg',
      },
    }

    it.each(Object.keys(parts))('%s', async (name) => {
      expect(await capture(<PartCard {...base} item={parts[name] as never} />)).toMatchSnapshot()
    })
  })

  describe('ServiceCard', () => {
    const services: Record<string, Record<string, unknown>> = {
      fullRange: {
        id: 's1', title: 'صيانة سيارات', price: 10, currency: 'OMR', images: img(2), governorate: 'مسقط',
        isVerified: true,
        raw: {
          providerName: 'ورشة النور', providerType: 'WORKSHOP', serviceType: 'MAINTENANCE', isHomeService: true,
          priceTo: 40, workingHoursOpen: '08:00', workingHoursClose: '18:00',
        },
      },
      fromPrice: {
        id: 's2', title: 'غسيل', price: 5, currency: 'USD', images: [],
        raw: { providerName: 'مغسلة', serviceType: 'CAR_WASH' },
      },
      priceToNotGreater: {
        id: 's3', title: 'سحب', price: 30, currency: 'OMR', images: img(1),
        raw: { priceTo: 30, serviceType: 'TOWING', providerType: 'INDIVIDUAL' },
      },
      priceTextOnly: { id: 's4', title: 'خدمة', price: 0, priceText: 'حسب الطلب', images: [], raw: {} },
      noPrice: { id: 's5', title: 'خدمة', images: [], raw: {} },
      verifiedFromRawUser: {
        id: 's9', title: 'موثق', price: 5, images: [], raw: { user: { isVerified: true } },
      },
      noRaw: { id: 's6', title: 'بدون raw', price: 15, images: img(1) },
      unknownTypes: {
        id: 's7', title: 'غريب', price: 1, images: [],
        raw: { serviceType: 'UNKNOWN_TYPE', providerType: 'UNKNOWN_PROVIDER' },
      },
      hoursOpenOnly: {
        id: 's8', title: 'ساعات', price: 1, images: [], raw: { workingHoursOpen: '09:00' },
      },
    }

    it.each(Object.keys(services))('%s', async (name) => {
      expect(await capture(<ServiceCard onPress={noop} fullWidth item={services[name] as never} />)).toMatchSnapshot()
    })
  })
})
