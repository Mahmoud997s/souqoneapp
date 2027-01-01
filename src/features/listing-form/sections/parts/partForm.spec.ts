import AsyncStorage from '@react-native-async-storage/async-storage'
import { EMPTY_PART_FORM, usePartWizardStore } from '../../../../store/partWizardStore'
import type { Part } from '../../../../types/listing.types'
import type { PartFormData } from '../../../../types/partForm.types'
import { getMaxListingYear } from '../../../../utils/listingYear'
import { partListingToFormData } from '../../../../utils/listing-forms/partListingToFormData'
import { specRows } from '../../form/specRows'
import { validateAllSteps, validateStep } from '../../validateStep'
import { mapPartBackendErrors } from './backendErrors'
import { PART_FORM } from './definition'
import { buildPartEditPayload, buildPartPayload } from './payload'
import { PART_SECTION } from './section'

const sale: PartFormData = {
  ...EMPTY_PART_FORM,
  dealType: 'SALE',
  partCategory: 'BRAKES',
  condition: 'NEW',
  isOriginal: 'true',
  title: 'ديسك فرامل أمامي',
  description: 'قطعة جديدة بالكرتون، ما تركبت',
  price: '38',
  governorateId: 1,
  wilayaId: 2,
  images: [{ uri: 'file://a.jpg' }],
}

const errorsOf = (step: number, change: Partial<PartFormData>) =>
  validateStep(PART_FORM, step, { ...sale, ...change }).errors

describe('part form rules', () => {
  it('accepts a complete sale whose photos are not uploaded yet', () => {
    expect(validateAllSteps(PART_FORM, sale)).toEqual({ isValid: true, invalidStep: null, errors: {} })
  })

  it('asks a wanted part for a price but no photo', () => {
    expect(validateAllSteps(PART_FORM, { ...sale, dealType: 'WANTED', images: [] })).toMatchObject({ isValid: true })
    expect(errorsOf(5, { dealType: 'WANTED', price: '' })).toEqual({ price: 'أدخل الميزانية المتوقعة' })
    expect(errorsOf(5, { price: '' })).toEqual({ price: 'أدخل سعر القطعة' })
  })

  it('asks the first step for every choice', () => {
    expect(Object.keys(errorsOf(1, { dealType: '', partCategory: '', condition: '', isOriginal: '' })).sort()).toEqual([
      'condition',
      'dealType',
      'isOriginal',
      'partCategory',
    ])
  })

  it('asks a warranty for its length and nothing when there is none', () => {
    expect(errorsOf(3, { hasWarranty: true })).toEqual({ warrantyDuration: 'اختر مدة الضمان' })
    expect(errorsOf(3, { hasWarranty: true, warrantyDuration: 'SIX_MONTHS' })).toEqual({})
    expect(errorsOf(3, { hasWarranty: false })).toEqual({})
  })

  it('keeps the compatible years in range and in order', () => {
    expect(errorsOf(4, { yearFrom: '1899' })).toHaveProperty('yearFrom')
    expect(errorsOf(4, { yearTo: String(getMaxListingYear() + 1) })).toHaveProperty('yearTo')
    expect(errorsOf(4, { yearFrom: '2010', yearTo: '2000' })).toHaveProperty('yearTo')
    expect(errorsOf(4, { yearFrom: '2010', yearTo: '2010' })).toEqual({})
  })

  it('marks the warranty length once the warranty is on', () => {
    expect(PART_SECTION.required(3, { ...sale, hasWarranty: true })).toContain('warrantyDuration')
    expect(PART_SECTION.required(3, sale)).not.toContain('warrantyDuration')
    expect(PART_SECTION.required(5, sale)).toEqual(expect.arrayContaining(['price', 'governorateId', 'wilayaId']))
  })
})

describe('part payloads', () => {
  it('sends a new part as the server names and types it', () => {
    const payload = buildPartPayload({ ...sale, partNumber: ' 04465 ', operationId: 'op-1' }, ['https://files/a.jpg'])

    expect(payload).toMatchObject({
      price: 38,
      isOriginal: true,
      partNumber: '04465',
      compatibleVehicleTypes: [],
      images: ['https://files/a.jpg'],
      operationId: 'op-1',
      currency: 'OMR',
    })
    expect(payload.warrantyDuration).toBeUndefined()
  })

  it('empties on the server what the edit emptied', () => {
    const opened: PartFormData = {
      ...sale,
      partNumber: '04465',
      quantity: 'ONE',
      hasWarranty: true,
      warrantyDuration: 'ONE_YEAR',
      compatibleVehicleTypes: ['CAR'],
      compatibleMakes: ['Toyota'],
      yearFrom: '2016',
      version: 3,
      images: [{ uri: 'https://files/a.jpg' }],
    }
    const edited = { ...opened, partNumber: '', quantity: '' as const, hasWarranty: false, compatibleMakes: [], yearFrom: '' }

    const payload = buildPartEditPayload(edited, ['https://files/a.jpg'], opened)

    expect(payload).toMatchObject({
      partNumber: null,
      quantity: null,
      warrantyDuration: null,
      hasWarranty: false,
      compatibleMakes: [],
      yearFrom: null,
      version: 3,
    })
    expect(payload).not.toHaveProperty('images')
  })
})

describe('a published part as the form holds it', () => {
  const part = {
    id: 'part-1',
    dealType: 'WANTED',
    title: 'مكينة كامري',
    partCategory: 'ENGINE',
    condition: 'LIKE_NEW',
    isOriginal: false,
    price: '120',
    version: 6,
    governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
    wilayaRef: { id: 2, nameAr: 'السيب', nameEn: 'Seeb' },
    images: [{ id: 'i1', url: 'https://files/a.jpg' }],
    whatsappEnabled: true,
  } as unknown as Part

  it('reads every value back into its field', () => {
    expect(partListingToFormData(part)).toMatchObject({
      dealType: 'WANTED',
      condition: 'NEW',
      isOriginal: 'false',
      price: '120',
      version: 6,
      governorateId: 1,
      wilayaName: 'السيب',
      images: [{ uri: 'https://files/a.jpg' }],
      whatsappEnabled: true,
    })
  })

  it('asks again for a deal type it does not know', () => {
    expect(partListingToFormData({ ...part, dealType: undefined }).dealType).toBe('')
  })
})

describe('a draft an earlier build saved', () => {
  const old = {
    state: {
      currentStep: 3,
      formData: {
        dealType: 'SALE',
        partCategory: 'BRAKES',
        condition: null,
        isOriginal: false,
        title: 'ديسك فرامل',
        price: 38,
        yearFrom: 2016,
        yearTo: null,
        quantity: null,
        governorateNameAr: 'مسقط',
        wilayaNameAr: 'السيب',
        images: [{ uri: 'file://second.jpg' }, { uri: 'file://cover.jpg', isPrimary: true }],
        existingImages: [],
        removedImageIds: [],
        imageLedger: null,
        currency: 'OMR',
      },
    },
    version: 1,
  }

  it('opens in the new form with its values and its cover first', async () => {
    await AsyncStorage.setItem('part-wizard-draft', JSON.stringify(old))

    await usePartWizardStore.persist.rehydrate()

    const { formData, currentStep, isDraft } = usePartWizardStore.getState()
    expect({ currentStep, isDraft }).toEqual({ currentStep: 3, isDraft: true })
    expect(formData).toMatchObject({
      price: '38',
      yearFrom: '2016',
      yearTo: '',
      condition: '',
      isOriginal: 'false',
      governorateName: 'مسقط',
      images: [{ uri: 'file://cover.jpg' }, { uri: 'file://second.jpg' }],
    })
    expect(formData).not.toHaveProperty('existingImages')
  })
})

describe('what the server refused', () => {
  it('puts each field on its step', () => {
    const mapped = mapPartBackendErrors({
      response: { data: { fieldErrors: [{ field: 'warrantyDuration', message: 'مدة الضمان مطلوبة' }, { field: 'compatibleModels', code: 'CONTENT_BLOCKED' }] } },
    })

    expect(Object.keys(mapped.fieldErrors)).toEqual(['warrantyDuration', 'compatibleModels'])
    expect(mapped.firstInvalidStep).toBe(3)
  })
})

describe('the review', () => {
  it('names the fit in words and the brands by their Arabic names', () => {
    const rows = specRows(PART_SECTION.steps[3], { ...sale, compatibleVehicleTypes: ['CAR'], compatibleMakes: ['Toyota'], yearFrom: '2016' })

    expect(rows).toEqual(
      expect.arrayContaining([
        { label: 'نوع المركبة', value: 'سيارات' },
        { label: 'الماركات', value: 'تويوتا' },
      ]),
    )
  })

  it('sums each section up for the edit page', () => {
    const summaries = PART_SECTION.steps.map((step) => step.summary(sale))

    expect(summaries[0]).toBe('للبيع، فرامل ومكابح، جديد')
    expect(summaries[3]).toBe('غير محدد')
    expect(summaries[4]).toContain('38')
  })

  it('sums the fit up from whatever it holds, years alone included', () => {
    const fit = PART_SECTION.steps[3]

    expect(fit.summary({ ...sale, yearFrom: '2024', yearTo: '2026' })).toBe('من 2024، إلى 2026')
    expect(fit.summary({ ...sale, compatibleVehicleTypes: ['CAR'], compatibleMakes: ['Toyota'] })).toBe('سيارات، تويوتا')
  })
})
