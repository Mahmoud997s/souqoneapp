import AsyncStorage from '@react-native-async-storage/async-storage'
import { EMPTY_EQUIPMENT_FORM, useEquipmentWizardStore } from '../../../../store/equipmentWizardStore'
import type { EquipmentFormData } from '../../../../types/equipmentForm.types'
import { specRows } from '../../form/specRows'
import { validateAllSteps, validateStep } from '../../validateStep'
import { mapEquipmentBackendErrors } from './backendErrors'
import { EQUIPMENT_FORM } from './definition'
import { buildEquipmentEditPayload, buildEquipmentPayload } from './payload'
import { EQUIPMENT_SECTION } from './section'

const sale: EquipmentFormData = {
  ...EMPTY_EQUIPMENT_FORM,
  dealType: 'SALE',
  equipmentType: 'EXCAVATOR',
  title: 'حفار كوماتسو PC200',
  description: 'صيانة دورية وجاهز للعمل فوراً',
  make: 'Komatsu',
  model: 'PC200-8',
  year: '2018',
  condition: 'USED',
  price: '18500',
  governorateId: 1,
  wilayaId: 2,
  images: [{ uri: 'file://a.jpg' }],
}

const wanted: Partial<EquipmentFormData> = {
  dealType: 'WANTED',
  make: '',
  model: '',
  year: '',
  condition: '',
  price: '',
  images: [],
  budgetMax: '500',
}

const errorsOf = (step: number, change: Partial<EquipmentFormData>) =>
  validateStep(EQUIPMENT_FORM, step, { ...sale, ...change }).errors

describe('equipment form rules', () => {
  it('accepts a complete sale whose photos are not uploaded yet', () => {
    expect(validateAllSteps(EQUIPMENT_FORM, sale)).toEqual({ isValid: true, invalidStep: null, errors: {} })
  })

  it('asks a wanted ad for no maker, year, condition or photo', () => {
    expect(validateAllSteps(EQUIPMENT_FORM, { ...sale, ...wanted })).toMatchObject({ isValid: true })
  })

  it('refuses a highest budget below the lowest one', () => {
    expect(errorsOf(4, { ...wanted, budgetMin: '900' })).toHaveProperty('budgetMax')
    expect(errorsOf(4, { ...wanted, budgetMin: '400' })).toEqual({})
  })

  it('takes either rental price', () => {
    expect(Object.keys(errorsOf(4, { dealType: 'RENTAL', price: '' }))).toEqual(['dailyPrice'])
    expect(errorsOf(4, { dealType: 'RENTAL', price: '', monthlyPrice: '700' })).toEqual({})
  })

  it('asks a written maker for two letters', () => {
    expect(errorsOf(3, { isOtherMake: true, make: 'X' })).toHaveProperty('make')
    expect(errorsOf(3, { isOtherMake: true, make: 'XCMG' })).toEqual({})
  })

  it('holds the title, description and measures to the lengths the server takes', () => {
    expect(errorsOf(1, { title: 'حفر', description: 'قصير' })).toEqual({
      title: 'يجب أن يكون العنوان 5 أحرف على الأقل',
      description: 'يجب أن يكون الوصف 10 أحرف على الأقل',
    })
    expect(Object.keys(errorsOf(3, { capacity: 'x'.repeat(51), power: 'x'.repeat(51), weight: 'x'.repeat(51) })).sort()).toEqual([
      'capacity',
      'power',
      'weight',
    ])
  })

  it('asks a sale for the year, the condition, a price and the place', () => {
    expect(Object.keys(errorsOf(3, { year: '1960', condition: '' })).sort()).toEqual(['condition', 'year'])
    expect(Object.keys(errorsOf(4, { price: '0', governorateId: null, wilayaId: null })).sort()).toEqual([
      'governorateId',
      'price',
      'wilayaId',
    ])
  })

  it('marks what the ad asks for as it stands', () => {
    expect(EQUIPMENT_SECTION.required(3, { dealType: 'SALE' })).toContain('make')
    expect(EQUIPMENT_SECTION.required(3, { dealType: 'WANTED' })).not.toContain('make')
    expect(EQUIPMENT_SECTION.required(4, { dealType: 'WANTED' })).toContain('budgetMax')
  })

  it('names the maker once in the review, in Arabic when listed', () => {
    const values = (form: EquipmentFormData) =>
      specRows(EQUIPMENT_SECTION.steps[2], form).map((row) => row.value)

    expect(values(sale)).toContain('كوماتسو')
    expect(values({ ...sale, isOtherMake: true, make: 'XCMG' }).filter((value) => value === 'XCMG')).toHaveLength(1)
  })

  it('says a wanted budget as one line, and the hours without their unit', () => {
    const rows = (step: number, change: Partial<EquipmentFormData>) =>
      specRows(EQUIPMENT_SECTION.steps[step], { ...sale, ...change })

    expect(rows(3, { ...wanted, budgetMin: '400' })).toContainEqual(
      expect.objectContaining({ label: 'الميزانية', value: 'من 400 إلى 500 ر.ع' }),
    )
    expect(rows(3, wanted)).toContainEqual(expect.objectContaining({ label: 'الميزانية', value: 'إلى 500 ر.ع' }))
    expect(rows(2, { hoursUsed: '4500' })).toContainEqual(
      expect.objectContaining({ label: 'ساعات التشغيل', value: '4,500' }),
    )
  })

  it("puts a server's message under the equipment field it names", () => {
    const mapped = mapEquipmentBackendErrors({ message: ['hoursUsed must not be less than 0'] })

    expect(mapped.fieldErrors).toHaveProperty('hoursUsed')
    expect(mapped.firstInvalidStep).toBe(3)
  })
})

describe('equipment payloads', () => {
  it('sends a sale without rental or wanted fields', () => {
    const payload = buildEquipmentPayload(
      { ...sale, dailyPrice: '40', budgetMax: '500', quantity: '3', withOperator: true, hoursUsed: '0' },
      ['https://files/a'],
    )

    expect(payload).toMatchObject({ price: 18500, hoursUsed: 0, withOperator: false, images: ['https://files/a'] })
    expect(payload).not.toHaveProperty('dailyPrice')
    expect(payload).not.toHaveProperty('budgetMax')
    expect(payload).not.toHaveProperty('quantity')
    expect(payload).not.toHaveProperty('isOtherMake')
  })

  it('sends what a wanted ad asks for, the maker too', () => {
    const payload = buildEquipmentPayload(
      { ...sale, ...wanted, make: 'Komatsu', budgetMin: '100', quantity: '2', rentalDuration: 'MONTHLY' },
      [],
    )

    expect(payload).toMatchObject({
      make: 'Komatsu',
      budgetMin: 100,
      budgetMax: 500,
      quantity: 2,
      rentalDuration: 'MONTHLY',
    })
    expect(payload).not.toHaveProperty('price')
  })

  it.each([true, false])('carries whatsappEnabled=%s and no phone number', (whatsappEnabled) => {
    const payload = buildEquipmentPayload({ ...sale, whatsappEnabled }, [])

    expect(payload.whatsappEnabled).toBe(whatsappEnabled)
    expect(JSON.stringify(payload)).not.toMatch(/contactPhone|"whatsapp"/)
  })

  it('tells the server what an edit emptied', () => {
    const opened = { ...sale, hoursUsed: '4500', capacity: '1.2', siteDetails: 'بوابة 3', features: ['كاميرا'], version: 4 }
    const form = { ...opened, hoursUsed: '', capacity: '', siteDetails: '', features: [] }

    expect(buildEquipmentEditPayload(form, ['file://a.jpg'], opened)).toMatchObject({
      version: 4,
      hoursUsed: null,
      capacity: null,
      siteDetails: null,
      features: [],
    })
  })

  it('sends the photos of an edit only when they changed', () => {
    expect(buildEquipmentEditPayload(sale, ['file://a.jpg'], sale)).not.toHaveProperty('images')
    expect(buildEquipmentEditPayload(sale, ['https://files/b'], sale)).toHaveProperty('images', ['https://files/b'])
  })

  it('leaves the deal type of rented equipment to the server', () => {
    const rented = { ...sale, dealType: 'RENTAL' as const, isDealTypeLocked: true }

    expect(buildEquipmentEditPayload(rented, [], rented)).not.toHaveProperty('dealType')
    expect(buildEquipmentEditPayload(sale, [], sale)).toHaveProperty('dealType', 'SALE')
  })
})

describe('an equipment draft saved by an earlier version', () => {
  const reopen = async (formData: object, currentStep: number) => {
    useEquipmentWizardStore.getState().resetForm()
    await AsyncStorage.setItem(
      'souqone_equipment_wizard_draft',
      JSON.stringify({ state: { formData, currentStep }, version: 0 }),
    )
    await useEquipmentWizardStore.persist.rehydrate()
    return useEquipmentWizardStore.getState()
  }

  it('keeps what was written, under its new names', async () => {
    const old = { title: 'معدة قديمة', make: 'ماركة', governorate: 'مسقط', city: 'السيب', existingImages: [] }

    const state = await reopen(old, 3)

    expect(state.currentStep).toBe(3)
    expect(state.isDraft).toBe(true)
    expect(state.formData).toMatchObject({
      title: 'معدة قديمة',
      isOtherMake: true,
      governorateName: 'مسقط',
      wilayaName: 'السيب',
    })
    expect(state.formData).not.toHaveProperty('existingImages')
  })

  it('drops an edit that was saved in the draft place', async () => {
    const state = await reopen({ title: 'إعلان منشور', editMode: true }, 4)

    expect(state.formData.title).toBe('')
    expect(state.currentStep).toBe(1)
  })
})
