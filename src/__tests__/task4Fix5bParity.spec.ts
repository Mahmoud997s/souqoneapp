import AsyncStorage from '@react-native-async-storage/async-storage'
import { getMaxListingYear, buildListingYears } from '../utils/listingYear'
import { EQUIPMENT_FORM } from '../features/listing-form/sections/equipment/definition'
import { BUS_FORM } from '../features/listing-form/sections/buses/definition'
import { buildBusPayload } from '../features/listing-form/sections/buses/payload'
import { validateStep } from '../features/listing-form/validateStep'
import { validateStep as validatePartStep } from '../hooks/usePartValidation'
import { formatListingPrice } from '../utils/listingPrice'
import { homeFeedSnapshotKey, readHomeFeedSnapshot } from '../features/home/utils/homeFeedSnapshot'
import { mapPartDetailViewModel } from '../features/listing-detail/data/mappers/mapPartDetail'
import { defaultPartFormData } from '../store/partWizardStore'
import { EMPTY_BUS_FORM } from '../store/busWizardStore'
import type { BusFormData } from '../types/busForm.types'
import { MAX_IMAGES_BY_SECTION } from '../constants/options/imageLimits'
import { buildPartListingPayload } from '../utils/parts/partWizardSubmitHelpers'

describe('TASK 4 FIX 5b Parity Suite', () => {
  it('G2 & G14: getMaxListingYear returns current year + 1 and buildListingYears respects min..max', () => {
    const expectedMax = new Date().getFullYear() + 1
    expect(getMaxListingYear()).toBe(expectedMax)
    const years = buildListingYears(1990)
    expect(years[0]).toBe(expectedMax)
    expect(years[years.length - 1]).toBe(1990)
  })

  it('G3: equipment WANTED allows empty make, model, and year', () => {
    const res = validateStep(EQUIPMENT_FORM, 3, {
      dealType: 'WANTED',
      make: '',
      model: '',
      year: '',
      condition: '',
    })
    expect(res.isValid).toBe(true)
    expect(res.errors).toEqual({})

    const saleRes = validateStep(EQUIPMENT_FORM, 3, {
      dealType: 'SALE',
      make: '',
      model: '',
      year: '',
      condition: '',
    })
    expect(saleRes.isValid).toBe(false)
    expect(saleRes.errors.make).toBeDefined()
    expect(saleRes.errors.model).toBeDefined()
    expect(saleRes.errors.year).toBeDefined()
    expect(saleRes.errors.condition).toBeDefined()
  })

  it('G4 & G5: bus validation enforces title >= 3, desc >= 10, and mileage unless NEW', () => {
    const baseBus: BusFormData = {
      ...EMPTY_BUS_FORM,
      dealType: 'SALE',
      busType: 'COASTER',
      make: 'Toyota',
      model: 'Coaster',
      year: '2022',
      capacity: '30',
      condition: 'USED',
      price: '12000',
      title: 'ab',
      description: 'short',
      governorateId: 1,
      wilayaId: 1,
      images: [{ uri: 'file:///bus.jpg' }],
    }

    const usedFail = validateStep(BUS_FORM, 3, baseBus)
    expect(usedFail.isValid).toBe(false)
    expect(usedFail.errors.title).toBeDefined()
    expect(usedFail.errors.description).toBeDefined()
    expect(usedFail.errors.mileage).toBeDefined()

    const newPass = validateStep(BUS_FORM, 3, {
      ...baseBus,
      title: 'حافلة جديدة',
      description: 'حافلة تويوتا كوستر بحالة الوكالة',
      condition: 'NEW',
      mileage: '',
    })
    expect(newPass.isValid).toBe(true)
  })

  it('G7 & G12: formatListingPrice never formats 0 / يوم', () => {
    expect(formatListingPrice({ dealType: 'RENTAL', dailyPrice: 0, monthlyPrice: 0, price: 0 }).amount).toBe(0)
    expect(formatListingPrice({ dealType: 'RENTAL', dailyPrice: 80, currency: 'OMR' }).priceText).toBe('80 ر.ع / يوم')
    expect(formatListingPrice({ isOperator: true, dailyRate: 50, currency: 'OMR' }).priceText).toBe('50 ر.ع / يوم')
    expect(
      formatListingPrice({ dealType: 'WANTED', budgetMin: 1000, budgetMax: 2500, currency: 'OMR' }).priceText,
    ).toBe('1,000 - 2,500 ر.ع')
  })

  it('G9: homeFeedSnapshot uses the v3 key and cleans up what earlier versions kept on first read', async () => {
    expect(homeFeedSnapshotKey('guest', 'cars')).toBe('home-feed:snapshot:v3:guest:cars')
    const old = ['home-feed:snapshot:v1:guest:cars', 'home-feed:snapshot:v2:u:1:all', 'home-feed:last-config:v1:guest']
    for (const key of [...old, 'another-key']) await AsyncStorage.setItem(key, '{"stale":true}')
    await readHomeFeedSnapshot('guest', 'cars')
    expect(await AsyncStorage.getAllKeys()).toEqual(['another-key'])
  })

  it('G10: mapPartDetailViewModel reads real dealType and omits missing condition', () => {
    const vm = mapPartDetailViewModel({
      id: 'p1',
      title: 'قطعة مطلوبة',
      dealType: 'WANTED',
      partCategory: 'ENGINE',
      isOriginal: true,
      budgetMin: 50,
      budgetMax: 120,
      currency: 'OMR',
    })
    expect(vm.dealType).toBe('WANTED')
    expect(vm.price.fullPriceLabel).toBe('50 - 120 ر.ع')
    expect(vm.conditionLabel).toBeUndefined()
  })

  it('G18, G19, G21, G26: bus & part create payloads include images; parts WANTED allows 0 images', () => {
    const busTooMany = Array.from({ length: MAX_IMAGES_BY_SECTION.buses + 1 }, (_, i) => ({ uri: `file://${i}.jpg` }))
    expect(validateStep(BUS_FORM, 2, { ...EMPTY_BUS_FORM, dealType: 'SALE', images: busTooMany }).isValid).toBe(false)

    const busPayload = buildBusPayload({ ...EMPTY_BUS_FORM, dealType: 'SALE' }, ['https://cdn.example.com/bus1.jpg'])
    expect(busPayload.images).toEqual(['https://cdn.example.com/bus1.jpg'])

    expect(validatePartStep(2, { ...defaultPartFormData, dealType: 'SALE', images: [] }).isValid).toBe(false)
    expect(validatePartStep(2, { ...defaultPartFormData, dealType: 'WANTED', images: [] }).isValid).toBe(true)

    const partPayload = buildPartListingPayload(
      { ...defaultPartFormData, dealType: 'SALE', title: 'قطعة', description: 'وصف القطعة كامل' },
      ['https://cdn.example.com/part1.jpg'],
    )
    expect(partPayload.images).toEqual(['https://cdn.example.com/part1.jpg'])
  })
})
