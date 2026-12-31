import AsyncStorage from '@react-native-async-storage/async-storage'
import { EMPTY_BUS_FORM, useBusWizardStore } from '../../../../store/busWizardStore'
import { CUSTOM_CATALOG_ID, type BusFormData } from '../../../../types/busForm.types'
import { specRows } from '../../form/specRows'
import { validateAllSteps, validateStep } from '../../validateStep'
import { mapBusBackendErrors } from './backendErrors'
import { BUS_FORM } from './definition'
import { buildBusEditPayload, buildBusPayload } from './payload'
import { BUS_SECTION } from './section'

const sale: BusFormData = {
  ...EMPTY_BUS_FORM,
  dealType: 'SALE',
  busType: 'COASTER',
  title: 'تويوتا كوستر 30 راكب',
  description: 'تكييف ممتاز وفحص دوري ساري',
  manufacturerId: 'maker-1',
  modelId: 'model-1',
  make: 'تويوتا',
  model: 'كوستر',
  year: '2020',
  capacity: '30',
  mileage: '120000',
  condition: 'USED',
  price: '9000',
  governorateId: 1,
  wilayaId: 2,
  images: [{ uri: 'file://a.jpg' }],
}

const contract: Partial<BusFormData> = {
  hasContract: true,
  contractType: 'SCHOOL',
  contractClient: 'مدرسة الشروق',
  contractMonthly: '450',
  contractDuration: '12',
}

const errorsOf = (step: number, change: Partial<BusFormData>) =>
  validateStep(BUS_FORM, step, { ...sale, ...change }).errors

describe('bus form rules', () => {
  it('accepts a complete sale whose photos are not uploaded yet', () => {
    expect(validateAllSteps(BUS_FORM, sale)).toEqual({ isValid: true, invalidStep: null, errors: {} })
  })

  it('asks a contract sale for the contract, and the end date stays optional', () => {
    expect(Object.keys(errorsOf(4, { hasContract: true }))).toEqual([
      'contractType',
      'contractClient',
      'contractMonthly',
      'contractDuration',
    ])
    expect(errorsOf(4, contract)).toEqual({})
  })

  it('takes either rental price, and holds a rental to no contract', () => {
    expect(Object.keys(errorsOf(4, { dealType: 'RENTAL', price: '' }))).toEqual(['dailyPrice'])
    expect(errorsOf(4, { dealType: 'RENTAL', price: '', monthlyPrice: '700', hasContract: true })).toEqual({})
  })

  it('asks for the mileage unless the bus is new', () => {
    expect(errorsOf(3, { mileage: '' })).toHaveProperty('mileage')
    expect(errorsOf(3, { mileage: '', condition: 'NEW' })).toEqual({})
  })

  it('takes a title of 200 letters, as the server does', () => {
    expect(errorsOf(3, { title: 'ب'.repeat(200) })).toEqual({})
    expect(errorsOf(3, { title: 'ب'.repeat(201) })).toHaveProperty('title')
  })

  it('marks what the ad asks for as it stands', () => {
    expect(BUS_SECTION.required(4, { dealType: 'SALE' })).not.toContain('contractType')
    expect(BUS_SECTION.required(4, { dealType: 'SALE', hasContract: true })).toContain('contractType')
    expect(BUS_SECTION.required(3, { dealType: 'SALE', condition: 'NEW' })).not.toContain('mileage')
  })

  it('names a written maker and model once in the review', () => {
    const typed = { ...sale, manufacturerId: CUSTOM_CATALOG_ID, modelId: CUSTOM_CATALOG_ID }

    const values = specRows(BUS_SECTION.steps[2], typed).map((row) => row.value)

    expect(values.filter((value) => value.includes('كوستر'))).toEqual(['تويوتا كوستر 30 راكب', 'تويوتا كوستر'])
  })

  it("puts a server's message under the bus field it names", () => {
    const mapped = mapBusBackendErrors({ message: ['capacity must not be less than 1'] })

    expect(mapped.fieldErrors).toHaveProperty('capacity')
    expect(mapped.firstInvalidStep).toBe(3)
  })
})

describe('bus payloads', () => {
  it('sends a sale without rental or contract fields, and no typed-name ids', () => {
    const payload = buildBusPayload(
      { ...sale, manufacturerId: CUSTOM_CATALOG_ID, modelId: CUSTOM_CATALOG_ID, dailyPrice: '40', contractClient: 'جهة' },
      ['https://files/a'],
    )

    expect(payload).toMatchObject({ make: 'تويوتا', price: 9000, hasContract: false, images: ['https://files/a'] })
    expect(payload.manufacturerId).toBeUndefined()
    expect(payload.modelId).toBeUndefined()
    expect(payload).not.toHaveProperty('dailyPrice')
    expect(payload).not.toHaveProperty('contractClient')
  })

  it.each([true, false])('carries whatsappEnabled=%s and no phone number', (whatsappEnabled) => {
    const payload = buildBusPayload({ ...sale, whatsappEnabled }, [])

    expect(payload.whatsappEnabled).toBe(whatsappEnabled)
    expect(JSON.stringify(payload)).not.toMatch(/contactPhone|"whatsapp"/)
  })

  it('tells the server what an edit emptied', () => {
    const opened = { ...sale, ...contract, plateNumber: '1234', features: ['ac'], contractExpiry: '2027-03-01', version: 4 }
    const form = { ...opened, plateNumber: '', features: [], hasContract: false, manufacturerId: CUSTOM_CATALOG_ID }

    expect(buildBusEditPayload(form, ['file://a.jpg'], opened)).toMatchObject({
      version: 4,
      plateNumber: null,
      features: [],
      manufacturerId: null,
      contractType: null,
      contractClient: null,
      contractMonthly: null,
      contractDuration: null,
      contractExpiry: null,
      hasContract: false,
    })
  })

  it('sends the photos of an edit only when they changed', () => {
    expect(buildBusEditPayload(sale, ['file://a.jpg'], sale)).not.toHaveProperty('images')
    expect(buildBusEditPayload(sale, ['https://files/b'], sale)).toHaveProperty('images', ['https://files/b'])
  })

  it('sends a new bus with no distance, whatever was typed', () => {
    expect(buildBusPayload({ ...sale, condition: 'NEW' }, [])).toMatchObject({ mileage: 0 })
    expect(buildBusEditPayload({ ...sale, condition: 'NEW' }, [], sale)).toMatchObject({ mileage: 0 })
  })

  it('leaves the deal type of a rented bus to the server', () => {
    const rented = { ...sale, dealType: 'RENTAL', isDealTypeLocked: true }

    expect(buildBusEditPayload(rented, [], rented)).not.toHaveProperty('dealType')
    expect(buildBusEditPayload(sale, [], sale)).toHaveProperty('dealType', 'SALE')
  })
})

describe('a bus draft saved by an earlier version', () => {
  const reopen = async (saved: object) => {
    useBusWizardStore.getState().resetForm()
    await AsyncStorage.setItem('bus-wizard-storage', JSON.stringify({ state: saved, version: 0 }))
    await useBusWizardStore.persist.rehydrate()
    return useBusWizardStore.getState()
  }

  it('keeps what was written, under its new names', async () => {
    const data = {
      title: 'باص قديم',
      make: 'ماركة',
      manufacturerId: null,
      governorateNameAr: 'مسقط',
      contractExpiry: null,
      images: ['file://front.jpg', 'file://seats.jpg'],
    }

    const state = await reopen({ data, currentStep: 3 })

    expect(state.currentStep).toBe(3)
    expect(state.isDraft).toBe(true)
    expect(state.formData).toMatchObject({
      title: 'باص قديم',
      manufacturerId: CUSTOM_CATALOG_ID,
      governorateName: 'مسقط',
      contractExpiry: '',
      images: [{ uri: 'file://front.jpg' }, { uri: 'file://seats.jpg' }],
    })
  })

  it('drops an edit that was saved in the draft place', async () => {
    const state = await reopen({ data: { title: 'إعلان منشور' }, currentStep: 4, editMode: true })

    expect(state.formData.title).toBe('')
    expect(state.currentStep).toBe(1)
  })
})
