import React from 'react'
import { render, fireEvent, act } from '@testing-library/react-native'
import { validateAllCarStepsBeforeSubmit, buildCarListingPayload } from '../utils/cars/carWizardSubmitHelpers'
import { getBusDealFilterOptions } from '../constants/options/dealType'
import { buildBusPayload } from '../utils/busPayload'
import { buildEquipmentListingPayload } from '../utils/equipment/equipmentWizardSubmitHelpers'
import { buildPartListingPayload } from '../utils/parts/partWizardSubmitHelpers'
import { carListingToFormData } from '../utils/listing-detail/carListingToFormData'
import { busListingToFormData } from '../utils/listing-detail/busListingToFormData'
import { mapCarBackendErrors } from '../hooks/useCarValidation'
import { startEdit } from '../navigation/listingRoutes'
import { BusStep1TypeCategory } from '../components/buses/wizard/BusStep1TypeCategory'
import { BusCategoriesGrid } from '../components/buses/landing/BusCategoriesGrid'
import { useCarWizardStore } from '../store/carWizardStore'
import { useBusWizardStore } from '../store/busWizardStore'
import { useEquipmentWizardStore } from '../store/equipmentWizardStore'
import { usePartWizardStore, defaultPartFormData } from '../store/partWizardStore'
import { buildBusesQueryParams, parseBusesInitialFilters } from '../utils/browse-filters/busesBrowseFilters'
import { makeBusDetail, makeEquipmentDetail } from './helpers/typedFixtures'
import type { CarDetailApi } from '../types/carDetailApi.types'
import type { BusDetailApi } from '../types/busDetailApi.types'

const mockRouterPush = jest.fn()
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
  router: { push: mockRouterPush },
}))

const PAYLOAD_KEYS = {
  carCreate:
    'bodyType brandId carModelId carTrimId condition dealType description doors driveType engineSize exteriorColor features fuelType governorateId horsepower images interior isPriceNegotiable latitude longitude mileage price seats title transmission whatsappEnabled wilayaId year',
  carEdit:
    'bodyType cancellationPolicy condition dailyPrice dealType deliveryAvailable depositAmount description doors driveType engineSize exteriorColor features fuelType governorateId horsepower insuranceIncluded interior isPriceNegotiable kmLimitPerDay latitude longitude mileage minRentalDays monthlyPrice price seats title transmission version whatsappEnabled wilayaId withDriver year',
  busSaleContract:
    'busType capacity contractClient contractDuration contractMonthly contractType currency dealType description governorateId hasContract isPriceNegotiable make manufacturerId model modelId price title whatsappEnabled wilayaId year',
  busRental:
    'busType capacity currency dailyPrice dealType description governorateId hasContract make manufacturerId model modelId title whatsappEnabled wilayaId withDriver year',
  equipmentCreate:
    'capacity condition dailyPrice dealType deliveryAvailable description equipmentType features governorateId hoursUsed images isPriceNegotiable latitude longitude make model monthlyPrice power title weight whatsappEnabled wilayaId withOperator year',
  equipmentWanted:
    'budgetMax budgetMin capacity condition dealType deliveryAvailable description equipmentType features governorateId hoursUsed isPriceNegotiable latitude longitude make model power quantity rentalDuration siteDetails title weight whatsappEnabled wilayaId withOperator year',
  partForm:
    'compatibleMakes compatibleModels compatibleVehicleTypes condition currency dealType description editListingId editMode existingImages governorateId governorateNameAr hasWarranty imageLedger images isOriginal isPriceNegotiable latitude longitude partCategory partNumber price quantity removedImageIds title version warrantyDuration whatsappEnabled wilayaId wilayaNameAr yearFrom yearTo',
  partCreate:
    'compatibleMakes compatibleModels compatibleVehicleTypes condition currency dealType description governorateId hasWarranty images isOriginal isPriceNegotiable latitude longitude partCategory partNumber price quantity title warrantyDuration whatsappEnabled wilayaId yearFrom yearTo',
  partEdit:
    'compatibleMakes compatibleModels compatibleVehicleTypes condition currency dealType description governorateId hasWarranty isOriginal isPriceNegotiable latitude longitude partCategory partNumber price quantity title warrantyDuration whatsappEnabled wilayaId yearFrom yearTo',
  equipmentEdit:
    'capacity condition dailyPrice dealType deliveryAvailable description equipmentType features governorateId hoursUsed isPriceNegotiable latitude longitude make model monthlyPrice power title weight whatsappEnabled wilayaId withOperator year',
} as const

function expectExactKeys(payload: object, shape: keyof typeof PAYLOAD_KEYS) {
  expect(Object.keys(payload).sort()).toEqual(PAYLOAD_KEYS[shape].split(' '))
}

describe('TASK 4 FIX 7: dealType create/edit flows, prefill, browse & car validation', () => {
  beforeEach(() => {
    useCarWizardStore.getState().resetForm()
    useBusWizardStore.getState().reset()
    useEquipmentWizardStore.getState().resetDraft()
    usePartWizardStore.getState().reset()
  })

  it('cars create and edit payloads send dealType with an exact key list', () => {
    const createForm = {
      ...useCarWizardStore.getState().formData,
      dealType: 'SALE' as const,
      title: 'تويوتا كامري 2023',
      description: 'سيارة نظيفة جداً وخالية من الحوادث',
      make: 'Toyota',
      model: 'Camry',
      brandId: 'brand-1',
      carModelId: 'model-1',
      year: '2023',
      condition: 'USED',
      mileage: '25000',
      price: '7500',
      governorateId: 1,
      wilayaId: 10,
    }
    const createPayload = buildCarListingPayload(createForm, ['https://cdn.example.com/c1.jpg'])
    expect(createPayload.dealType).toBe('SALE')
    expectExactKeys(createPayload, 'carCreate')

    const missingDealValidation = validateAllCarStepsBeforeSubmit({ ...createForm, dealType: '' })
    expect(missingDealValidation.isValid).toBe(false)
    expect(missingDealValidation.invalidStep).toBe(1)
    expect(missingDealValidation.errors.dealType).toBeTruthy()
    expect(() => buildCarListingPayload({ ...createForm, dealType: '' }, [])).toThrow()

    const busDealOpts = getBusDealFilterOptions()
    const busSaleOpt = busDealOpts.find((o) => o.id === 'SALE')
    const busContractOpt = busDealOpts.find((o) => o.id === 'SALE_WITH_CONTRACT')
    expect(busSaleOpt).toBeDefined()
    expect(busSaleOpt?.dealType).toBe('SALE')
    expect(busSaleOpt?.hasContract).toBeUndefined()
    expect(busContractOpt).toBeDefined()
    expect(busContractOpt?.dealType).toBe('SALE')
    expect(busContractOpt?.hasContract).toBe(true)

    const rawCar: CarDetailApi = {
      id: 'car-edit-1',
      version: 2,
      status: 'ACTIVE',
      title: 'كامري للإيجار',
      description: 'متاحة للإيجار اليومي',
      dealType: 'RENTAL',
      condition: 'USED',
      price: 0,
      dailyPrice: 25,
      currency: 'OMR',
      isPriceNegotiable: false,
      viewCount: 0,
      make: 'Toyota',
      model: 'Camry',
      year: 2023,
      mileage: 25000,
      governorateId: 1,
      wilayaId: 10,
      images: [{ id: 'img-1', url: 'https://cdn.example.com/c1.jpg', isPrimary: true, order: 0 }],
      seller: { id: 'u1', username: 'seller1', isVerified: true, createdAt: '2025-01-01T00:00:00Z' },
      createdAt: '2026-01-01T00:00:00Z',
    }
    const prefilled = carListingToFormData(rawCar)
    expect(prefilled.dealType).toBe('RENTAL')
    const editPayload = buildCarListingPayload(
      { ...useCarWizardStore.getState().formData, ...prefilled, editMode: true, editListingId: 'car-edit-1' },
      []
    )
    expect(editPayload.dealType).toBe('RENTAL')
    expectExactKeys(editPayload, 'carEdit')
  })

  it('buses create and edit prefill preserve dealType and hasContract (and RENTAL clears hasContract)', () => {
    const saleContractBus: BusDetailApi = {
      id: 'bus-contract-1',
      slug: 'bus-contract-1',
      title: 'حافلة بعقد تشغيل',
      description: 'عقد ساري لمدة سنتين',
      dealType: 'SALE',
      hasContract: true,
      busType: 'COASTER',
      make: 'Toyota',
      model: 'Coaster',
      year: 2022,
      capacity: 30,
      price: 22000,
      currency: 'OMR',
      isPriceNegotiable: false,
      features: [],
      status: 'ACTIVE',
      hiddenByOwnerStatus: false,
      isPremium: false,
      viewCount: 0,
      userId: 'u1',
      withDriver: false,
      whatsappEnabled: false,
      user: { id: 'u1', username: 'seller1', isVerified: true, createdAt: '2025-01-01T00:00:00Z' },
      images: [{ id: 'i1', url: 'https://cdn.example.com/b1.jpg', isPrimary: true, order: 0 }],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      version: 1,
      governorateId: 1,
      wilayaId: 10,
      contractType: 'SCHOOL_TRANSPORT',
      contractClient: 'مدرسة مسقط',
      contractMonthly: 700,
      contractDuration: 24,
    }
    const contractPrefill = busListingToFormData(saleContractBus)
    expect(contractPrefill.dealType).toBe('SALE')
    expect(contractPrefill.hasContract).toBe(true)

    const contractPayload = buildBusPayload({ ...useBusWizardStore.getState().data, ...contractPrefill })
    expect(contractPayload.dealType).toBe('SALE')
    expect(contractPayload.hasContract).toBe(true)
    expectExactKeys(contractPayload, 'busSaleContract')

    const rentalPrefill = busListingToFormData({
      ...saleContractBus,
      id: 'bus-rent-1',
      dealType: 'RENTAL',
      hasContract: false,
      dailyPrice: 45,
    })
    expect(rentalPrefill.dealType).toBe('RENTAL')
    expect(rentalPrefill.hasContract).toBe(false)

    const rentalPayload = buildBusPayload({ ...useBusWizardStore.getState().data, ...rentalPrefill })
    expect(rentalPayload.dealType).toBe('RENTAL')
    expect(rentalPayload.hasContract).toBe(false)
    expectExactKeys(rentalPayload, 'busRental')
  })

  it('equipment create and edit payloads send dealType with an exact key list', () => {
    const createPayload = buildEquipmentListingPayload(
      {
        ...useEquipmentWizardStore.getState().formData,
        dealType: 'RENTAL',
        equipmentType: 'EXCAVATOR',
        title: 'حفار للإيجار',
        description: 'حفار بحالة ممتازة للإيجار اليومي',
        dailyPrice: '90',
        governorate: 'مسقط',
        city: 'السيب',
        governorateId: 1,
        wilayaId: 10,
      },
      ['https://cdn.example.com/e1.jpg']
    )
    expect(createPayload.dealType).toBe('RENTAL')
    expectExactKeys(createPayload, 'equipmentCreate')

    const editPayload = buildEquipmentListingPayload(
      {
        ...useEquipmentWizardStore.getState().formData,
        dealType: 'WANTED',
        equipmentType: 'CRANE',
        title: 'مطلوب رافعة',
        description: 'مطلوب رافعة لمشروع في صحار',
        budgetMax: '5000',
        editMode: true,
        editListingId: 'eq-edit-1',
        governorateId: 2,
        wilayaId: 20,
      },
      []
    )
    expect(editPayload.dealType).toBe('WANTED')
    expectExactKeys(editPayload, 'equipmentWanted')
  })

  it('parts edit prefill sets dealType with an exact key list', () => {
    usePartWizardStore.getState().setEditMode('part-1', {
      dealType: 'WANTED',
      title: 'مطلوب كمبروسر',
      partCategory: 'ENGINE',
      condition: 'USED',
    })
    const formData = usePartWizardStore.getState().formData
    expect(formData.dealType).toBe('WANTED')
    expectExactKeys(formData, 'partForm')
  })

  it('buses browse SALE_WITH_CONTRACT filter sends dealType=SALE and hasContract=true', () => {
    const parsed = parseBusesInitialFilters({ dealType: 'SALE', hasContract: 'true' })
    expect(parsed).toEqual({ dealType: 'SALE', hasContract: true })
    const query = buildBusesQueryParams(parsed)
    expect(query).toStrictEqual({ dealType: 'SALE', hasContract: true })
  })

  it('useCarValidation FIX 1: backend fieldErrors and Arabic message for dealType map to step 1', () => {
    const byField = mapCarBackendErrors({
      fieldErrors: [{ field: 'dealType', message: 'نوع الإعلان غير صالح' }],
    })
    expect(byField.firstInvalidStep).toBe(1)
    expect(byField.fieldErrors.dealType).toBe('نوع الإعلان غير صالح')

    const byArabic = mapCarBackendErrors({
      message: 'نوع الإعلان مطلوب ولا يمكن تركه فارغاً',
    })
    expect(byArabic.firstInvalidStep).toBe(1)
    expect(byArabic.fieldErrors.dealType).toBe('نوع الإعلان مطلوب ولا يمكن تركه فارغاً')
  })

  it('parts create and edit payloads via buildPartListingPayload + startEdit prefill preserve dealType', () => {
    const createPayload = buildPartListingPayload(
      {
        ...defaultPartFormData,
        dealType: 'WANTED',
        title: 'مطلوب كمبروسر',
        description: 'كمبروسر تويوتا كامري أصلي',
        partCategory: 'ENGINE',
        condition: 'USED',
      },
      ['https://cdn.example.com/part1.jpg']
    )
    expect(createPayload.dealType).toBe('WANTED')
    expectExactKeys(createPayload, 'partCreate')

    const route = startEdit('SPARE_PART', {
      id: 'part-edit-1',
      dealType: 'WANTED',
      title: 'مطلوب كمبروسر',
      description: 'كمبروسر تويوتا كامري أصلي',
      partCategory: 'ENGINE',
      condition: 'USED',
    })
    expect(route).toBe('/parts/new')
    const prefilled = usePartWizardStore.getState().formData
    expect(prefilled.dealType).toBe('WANTED')

    const editPayload = buildPartListingPayload(prefilled)
    expect(editPayload.dealType).toBe('WANTED')
    expectExactKeys(editPayload, 'partEdit')
  })

  it('equipment edit prefill via initEditMode(EquipmentDetailApi) preserves dealType', () => {
    const detail = makeEquipmentDetail({
      id: 'eq-edit-real-1',
      dealType: 'RENTAL',
      equipmentType: 'EXCAVATOR',
      title: 'حفار للإيجار',
      description: 'حفار بحالة ممتازة للإيجار اليومي',
      dailyPrice: 95,
      governorateId: 1,
      wilayaId: 10,
    })
    useEquipmentWizardStore.getState().initEditMode(detail)
    const prefilled = useEquipmentWizardStore.getState().formData
    expect(prefilled.dealType).toBe('RENTAL')

    const editPayload = buildEquipmentListingPayload(prefilled, [])
    expect(editPayload.dealType).toBe('RENTAL')
    expectExactKeys(editPayload, 'equipmentEdit')
  })

  it('buses RENTAL with hasContract=true opens with hasContract=false and BusStep1TypeCategory renders switch state', async () => {
    const rentalPrefill = busListingToFormData(
      makeBusDetail({ dealType: 'RENTAL', hasContract: true })
    )
    expect(rentalPrefill.dealType).toBe('RENTAL')
    expect(rentalPrefill.hasContract).toBe(false)

    const saleScreen = await render(
      React.createElement(BusStep1TypeCategory, {
        data: {
          ...useBusWizardStore.getState().data,
          dealType: 'SALE',
          hasContract: true,
        },
        errors: {},
        onUpdateField: jest.fn(),
      })
    )
    expect(saleScreen.getByTestId('bus-has-contract-switch').props.value).toBe(true)

    const rentalScreen = await render(
      React.createElement(BusStep1TypeCategory, {
        data: {
          ...useBusWizardStore.getState().data,
          dealType: 'RENTAL',
          hasContract: false,
        },
        errors: {},
        onUpdateField: jest.fn(),
      })
    )
    expect(rentalScreen.queryByTestId('bus-has-contract-switch')).toBeNull()
  })

  it('BusCategoriesGrid pressing sale-with-contract tile pushes dealType=SALE and hasContract=true', async () => {
    mockRouterPush.mockClear()
    const { getByText } = await render(React.createElement(BusCategoriesGrid))
    await act(async () => {
      fireEvent.press(getByText('بيع مع عقد تشغيل'))
    })
    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/buses/browse',
      params: { dealType: 'SALE', hasContract: 'true' },
    })
  })
})
