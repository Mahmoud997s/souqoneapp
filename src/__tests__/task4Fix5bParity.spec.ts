import AsyncStorage from '@react-native-async-storage/async-storage'
import { getMaxListingYear, buildListingYears } from '../utils/listingYear'
import { validateEquipmentStep } from '../hooks/useEquipmentValidation'
import { validateStep3 as validateBusStep3, validateStep2 as validateBusStep2 } from '../hooks/useBusValidation'
import { validateStep as validatePartStep } from '../hooks/usePartValidation'
import { formatListingPrice } from '../utils/listingPrice'
import { formatSimilarListingPrice } from '../utils/listing-detail/formatSimilarListingPrice'
import { homeFeedSnapshotKey, readHomeFeedSnapshot } from '../features/home/utils/homeFeedSnapshot'
import { mapPartDetailViewModel } from '../screens/parts/mappers/partDetailViewModel'
import { defaultPartFormData } from '../store/partWizardStore'
import { BusWizardData } from '../store/busWizardStore'
import { MAX_IMAGES_BY_SECTION } from '../constants/options/imageLimits'
import { buildBusPayload } from '../utils/busPayload'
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
    const res = validateEquipmentStep(3, {
      dealType: 'WANTED',
      make: '',
      model: '',
      year: '',
      condition: '',
    })
    expect(res.isValid).toBe(true)
    expect(res.errors).toEqual({})

    const saleRes = validateEquipmentStep(3, {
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
    const baseBus: BusWizardData = {
      dealType: 'SALE',
      hasContract: false,
      busType: 'COASTER',
      make: 'Toyota',
      model: 'Coaster',
      manufacturerId: null,
      modelId: null,
      year: '2022',
      capacity: '30',
      condition: 'USED',
      transmission: 'MANUAL',
      fuelType: 'DIESEL',
      mileage: '',
      plateNumber: '',
      features: [],
      price: '12000',
      currency: 'OMR',
      isPriceNegotiable: false,
      dailyPrice: '',
      monthlyPrice: '',
      withDriver: false,
      contractType: '',
      contractClient: '',
      contractMonthly: '',
      contractDuration: '',
      contractExpiry: null,
      title: 'ab',
      description: 'short',
      governorateId: 1,
      wilayaId: 1,
      governorateNameAr: 'مسقط',
      wilayaNameAr: 'السيب',
      latitude: null,
      longitude: null,
      images: [{ uri: 'file:///bus.jpg' }],
      existingImages: [],
      removedImageIds: [],
      whatsappEnabled: true,
    }

    const usedFail = validateBusStep3(baseBus)
    expect(usedFail.isValid).toBe(false)
    expect(usedFail.errors.title).toBeDefined()
    expect(usedFail.errors.description).toBeDefined()
    expect(usedFail.errors.mileage).toBeDefined()

    const newPass = validateBusStep3({
      ...baseBus,
      title: 'حافلة جديدة',
      description: 'حافلة تويوتا كوستر بحالة الوكالة',
      condition: 'NEW',
      mileage: '',
    })
    expect(newPass.isValid).toBe(true)
  })

  it('G7 & G12: formatListingPrice & formatSimilarListingPrice never format 0 / يوم', () => {
    expect(formatListingPrice({ dealType: 'RENTAL', dailyPrice: 0, monthlyPrice: 0, price: 0 }).amount).toBe(0)
    expect(formatSimilarListingPrice({ dealType: 'RENTAL', dailyPrice: 0, monthlyPrice: 0, price: 0 })).toBe('')
    expect(formatSimilarListingPrice({ dealType: 'RENTAL', dailyPrice: 80, currency: 'OMR' })).toBe('80 ر.ع / يوم')
    expect(formatListingPrice({ isOperator: true, dailyRate: 50, currency: 'OMR' }).priceText).toBe('50 ر.ع / يوم')
    expect(
      formatListingPrice({ dealType: 'WANTED', budgetMin: 1000, budgetMax: 2500, currency: 'OMR' }).priceText,
    ).toBe('1,000 - 2,500 ر.ع')
  })

  it('G9: homeFeedSnapshot uses v2 key and cleans up v1 keys on first read', async () => {
    expect(homeFeedSnapshotKey('guest', 'cars')).toBe('home-feed:snapshot:v2:guest:cars')
    await AsyncStorage.setItem('home-feed:snapshot:v1:guest:cars', '{"stale":true}')
    await readHomeFeedSnapshot('guest', 'cars')
    const keys = await AsyncStorage.getAllKeys()
    expect(keys.some((k) => k.startsWith('home-feed:snapshot:v1:'))).toBe(false)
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
    expect(vm.price.dealType).toBe('WANTED')
    expect(vm.price.fullPriceLabel).toBe('50 - 120 ر.ع')
    expect(vm.condition).toBeUndefined()
    expect(vm.conditionLabel).toBeUndefined()
  })

  it('G18, G19, G21, G26: bus & part create payloads include images; parts WANTED allows 0 images', () => {
    const busTooMany = Array.from({ length: MAX_IMAGES_BY_SECTION.buses + 1 }, (_, i) => ({ uri: `file://${i}.jpg` }))
    expect(validateBusStep2({
      dealType: 'SALE',
      hasContract: false,
      busType: 'COASTER',
      make: '',
      model: '',
      manufacturerId: null,
      modelId: null,
      year: '',
      capacity: '',
      condition: '',
      transmission: '',
      fuelType: '',
      mileage: '',
      plateNumber: '',
      features: [],
      price: '',
      currency: 'OMR',
      isPriceNegotiable: false,
      dailyPrice: '',
      monthlyPrice: '',
      withDriver: false,
      contractType: '',
      contractClient: '',
      contractMonthly: '',
      contractDuration: '',
      contractExpiry: null,
      title: '',
      description: '',
      governorateId: null,
      wilayaId: null,
      governorateNameAr: '',
      wilayaNameAr: '',
      latitude: null,
      longitude: null,
      images: busTooMany,
      existingImages: [],
      removedImageIds: [],
      whatsappEnabled: true,
    }).isValid).toBe(false)

    const busPayload = buildBusPayload(
      {
        dealType: 'SALE',
        hasContract: false,
        busType: 'COASTER',
        make: 'Toyota',
        model: 'Coaster',
        manufacturerId: null,
        modelId: null,
        year: '2022',
        capacity: '30',
        condition: 'USED',
        transmission: 'MANUAL',
        fuelType: 'DIESEL',
        mileage: '50000',
        plateNumber: '',
        features: [],
        price: '12000',
        currency: 'OMR',
        isPriceNegotiable: false,
        dailyPrice: '',
        monthlyPrice: '',
        withDriver: false,
        contractType: '',
        contractClient: '',
        contractMonthly: '',
        contractDuration: '',
        contractExpiry: null,
        title: 'حافلة',
        description: 'وصف الحافلة كامل',
        governorateId: 1,
        wilayaId: 1,
        governorateNameAr: '',
        wilayaNameAr: '',
        latitude: null,
        longitude: null,
        images: [],
        existingImages: [],
        removedImageIds: [],
        whatsappEnabled: true,
      },
      ['https://cdn.example.com/bus1.jpg'],
    )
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
