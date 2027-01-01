import AsyncStorage from '@react-native-async-storage/async-storage'
import { EMPTY_SERVICE_FORM, useServiceWizardStore } from '../../../../store/serviceWizardStore'
import type { Service } from '../../../../types/listing.types'
import type { ServiceFormData } from '../../../../types/serviceForm.types'
import { serviceListingToFormData } from '../../../../utils/listing-forms/serviceListingToFormData'
import { specRows } from '../../form/specRows'
import { validateAllSteps, validateStep } from '../../validateStep'
import { mapServiceBackendErrors } from './backendErrors'
import { SERVICE_FORM } from './definition'
import { buildServiceEditPayload, buildServicePayload } from './payload'
import { SERVICE_SECTION } from './section'

const workshop: ServiceFormData = {
  ...EMPTY_SERVICE_FORM,
  serviceType: 'MAINTENANCE',
  providerType: 'WORKSHOP',
  providerName: 'كراج النجوم',
  title: 'صيانة وفحص شامل',
  description: 'فحص كمبيوتر وميكانيكا عامة',
  priceFrom: '5',
  governorateId: 1,
  wilayaId: 2,
  images: [{ uri: 'file://a.jpg' }],
}

const errorsOf = (step: number, change: Partial<ServiceFormData>) =>
  validateStep(SERVICE_FORM, step, { ...workshop, ...change }).errors

describe('service form rules', () => {
  it('accepts a complete service whose photos are not uploaded yet and whose hours are unsaid', () => {
    expect(validateAllSteps(SERVICE_FORM, workshop)).toEqual({ isValid: true, invalidStep: null, errors: {} })
  })

  it('asks who offers what', () => {
    expect(errorsOf(1, { serviceType: '', providerType: '', providerName: 'اب' })).toEqual({
      serviceType: 'اختر نوع الخدمة',
      providerType: 'اختر صفة مقدم الخدمة',
      providerName: 'اسم مقدم الخدمة لازم يكون 3 أحرف على الأقل',
    })
  })

  it('asks for a starting price, and a top price that is not below it', () => {
    expect(errorsOf(5, { priceFrom: '' })).toEqual({ priceFrom: 'أدخل سعر الخدمة' })
    expect(errorsOf(5, { priceFrom: '40', priceTo: '5' })).toEqual({ priceTo: 'السعر الأعلى ما يقل عن «يبدأ من»' })
    expect(errorsOf(5, { priceFrom: '40', priceTo: '40' })).toEqual({})
  })

  it('marks what each step asks for', () => {
    expect(SERVICE_SECTION.required(1, workshop)).toEqual(expect.arrayContaining(['serviceType', 'providerType', 'providerName']))
    expect(SERVICE_SECTION.required(5, workshop)).toEqual(expect.arrayContaining(['priceFrom', 'governorateId', 'wilayaId']))
    expect(SERVICE_SECTION.required(5, workshop)).not.toContain('priceTo')
  })
})

describe('service payloads', () => {
  it('sends a new service as the server names and types it', () => {
    const payload = buildServicePayload(
      { ...workshop, specializations: ['AC_REPAIR'], workingDays: ['الأحد', 'السبت'], workingHoursOpen: '08:00', operationId: 'op-1' },
      ['https://files/a.jpg'],
    )

    expect(payload).toMatchObject({
      priceFrom: 5,
      specializations: ['AC_REPAIR'],
      workingDays: ['السبت', 'الأحد'],
      workingHoursOpen: '08:00',
      images: ['https://files/a.jpg'],
      operationId: 'op-1',
      currency: 'OMR',
    })
    expect(payload.workingHoursClose).toBeUndefined()
    expect(payload.address).toBeUndefined()
  })

  it('leaves out a specialisation of another type of service, which the server would refuse', () => {
    const payload = buildServicePayload({ ...workshop, serviceType: 'TOWING', specializations: ['AC_REPAIR', 'HYDRAULIC_FLATBED'] }, [])

    expect(payload.specializations).toEqual(['HYDRAULIC_FLATBED'])
  })

  it('empties on the server what the edit emptied', () => {
    const opened: ServiceFormData = {
      ...workshop,
      specializations: ['AC_REPAIR'],
      workingDays: ['السبت'],
      workingHoursOpen: '08:00',
      workingHoursClose: '20:00',
      priceTo: '40',
      address: 'شارع 8',
      website: 'instagram.com/mygarage',
      latitude: 23.5,
      longitude: 58.4,
      version: 3,
      images: [{ uri: 'https://files/a.jpg' }],
    }
    const edited: ServiceFormData = {
      ...opened,
      specializations: [],
      workingDays: [],
      workingHoursOpen: '',
      workingHoursClose: '',
      priceTo: '',
      address: ' ',
      website: '',
      latitude: null,
      longitude: null,
    }

    const payload = buildServiceEditPayload(edited, ['https://files/a.jpg'], opened)

    expect(payload).toMatchObject({
      specializations: [],
      workingDays: [],
      workingHoursOpen: null,
      workingHoursClose: null,
      priceTo: null,
      address: null,
      website: null,
      latitude: null,
      longitude: null,
      version: 3,
    })
    expect(payload).not.toHaveProperty('images')
  })
})

describe('a published service as the form holds it', () => {
  const service = {
    id: 'srv-1',
    title: 'سطحة',
    serviceType: 'TOWING',
    providerType: 'INDIVIDUAL',
    providerName: 'أبو سالم',
    priceFrom: '10',
    priceTo: null,
    workingDays: ['الإثنين', 'saturday'],
    workingHoursOpen: '07:30',
    version: 6,
    governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
    wilayaRef: { id: 2, nameAr: 'السيب', nameEn: 'Seeb' },
    images: [{ id: 'i1', url: 'https://files/a.jpg' }],
    whatsappEnabled: true,
  } as unknown as Service

  it('reads every value back into its field, with the days spelled as the server takes them', () => {
    expect(serviceListingToFormData(service)).toMatchObject({
      priceFrom: '10',
      priceTo: '',
      workingDays: ['السبت', 'الاثنين'],
      workingHoursOpen: '07:30',
      workingHoursClose: '',
      version: 6,
      governorateId: 1,
      wilayaName: 'السيب',
      images: [{ uri: 'https://files/a.jpg' }],
      whatsappEnabled: true,
    })
  })
})

describe('a draft an earlier build saved', () => {
  const old = {
    state: {
      currentStep: 5,
      formData: {
        serviceType: 'CLEANING',
        providerType: null,
        providerName: 'مغسلة',
        title: 'غسيل بخار',
        priceFrom: 3,
        priceTo: null,
        workingHoursOpen: null,
        governorateNameAr: 'مسقط',
        wilayaNameAr: 'السيب',
        images: [{ uri: 'file://second.jpg' }, { uri: 'file://cover.jpg', isPrimary: true }],
        existingImages: [],
        removedImageIds: [],
        currency: 'OMR',
      },
    },
    version: 0,
  }

  it('opens in the new form with its values and its cover first', async () => {
    await AsyncStorage.setItem('service-wizard-draft', JSON.stringify(old))

    await useServiceWizardStore.persist.rehydrate()

    const { formData, currentStep, isDraft } = useServiceWizardStore.getState()
    expect({ currentStep, isDraft }).toEqual({ currentStep: 5, isDraft: true })
    expect(formData).toMatchObject({
      providerType: '',
      priceFrom: '3',
      priceTo: '',
      workingHoursOpen: '',
      governorateName: 'مسقط',
      images: [{ uri: 'file://cover.jpg' }, { uri: 'file://second.jpg' }],
    })
    expect(formData).not.toHaveProperty('existingImages')
  })
})

describe('what the server refused', () => {
  it('puts each field on its step', () => {
    const mapped = mapServiceBackendErrors({
      response: { data: { fieldErrors: [{ field: 'website', code: 'CONTENT_BLOCKED' }, { field: 'workingHoursOpen', message: 'صيغة وقت الفتح يجب أن تكون HH:mm' }] } },
    })

    expect(Object.keys(mapped.fieldErrors).sort()).toEqual(['website', 'workingHoursOpen'])
    expect(mapped.firstInvalidStep).toBe(4)
  })
})

describe('the review', () => {
  it('lists the week and the hours as the page will show them', () => {
    const rows = specRows(SERVICE_SECTION.steps[3], { ...workshop, workingDays: ['الأحد', 'السبت'], workingHoursOpen: '08:00' })

    expect(rows).toEqual([
      expect.objectContaining({ label: 'الأيام', value: 'السبت، الأحد' }),
      expect.objectContaining({ label: 'من', value: '08:00 ص' }),
      expect.objectContaining({ label: 'إلى', value: 'غير محدد' }),
    ])
  })

  it('writes the price as a range on one line', () => {
    const rows = specRows(SERVICE_SECTION.steps[4], { ...workshop, priceTo: '40' })

    expect(rows[0]).toMatchObject({ label: 'السعر', value: 'من 5 ر.ع إلى 40 ر.ع' })
  })

  it('sums each section up for the edit page', () => {
    const summaries = SERVICE_SECTION.steps.map((step) => step.summary(workshop))

    expect(summaries[0]).toBe('صيانة وميكانيكا، كراج النجوم')
    expect(summaries[3]).toBe('غير محدد')
    expect(summaries[4]).toContain('من 5')
  })

  it('sums the schedule up from hours set with no days', () => {
    const schedule = SERVICE_SECTION.steps[3]

    expect(schedule.summary({ ...workshop, workingHoursOpen: '08:00' })).toBe('من 08:00 ص')
    expect(schedule.summary({ ...workshop, workingDays: ['السبت'], workingHoursOpen: '08:00' })).toBe('يوم، من 08:00 ص')
  })
})
