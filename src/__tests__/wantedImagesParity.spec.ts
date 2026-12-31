/**
 * G26 (his decision Dec 20): images on a WANTED listing are optional in cars, equipment and parts
 * (a buyer may add a reference photo), and required (at least 1) for every other deal type.
 * Matches the server at #244 c925d342 (listing-images.guard SECTIONS_WITH_OPTIONAL_WANTED_IMAGES).
 * Buses have no WANTED and keep at least 1 image.
 */
import { validateCarStep } from '../features/listing-form/sections/cars/validate'
import { validateEquipmentStep } from '../hooks/useEquipmentValidation'
import { validateStep as validatePartStep } from '../hooks/usePartValidation'
import { buildCarListingPayload } from '../utils/cars/carWizardSubmitHelpers'
import { buildEquipmentListingPayload } from '../utils/equipment/equipmentWizardSubmitHelpers'
import { buildPartListingPayload } from '../utils/parts/partWizardSubmitHelpers'
import { useCarWizardStore } from '../store/carWizardStore'
import { useEquipmentWizardStore } from '../store/equipmentWizardStore'
import { usePartWizardStore } from '../store/partWizardStore'
import { MAX_IMAGES_BY_SECTION } from '../constants/options/imageLimits'
import type { EquipmentType } from '../types/equipment.types'

const IMAGES_STEP = 2
const TWO_URLS = ['https://cdn.example.test/u/a.jpg', 'https://cdn.example.test/u/b.jpg']
const localImage = (n: number) => ({ uri: `file:///local-${n}.jpg` })

beforeEach(() => {
  useCarWizardStore.getState().resetForm()
  useEquipmentWizardStore.getState().resetDraft()
  usePartWizardStore.getState().reset()
})

describe('G26 cars: WANTED images optional, other deal types need at least 1', () => {
  const base = () => ({ ...useCarWizardStore.getState().formData, carMakeId: 'make-1', carModelId: 'model-1' })

  it('WANTED with 0 images passes the images step and sends no images', () => {
    const formData = { ...base(), dealType: 'WANTED' as const, images: [], existingImages: [] }
    expect(validateCarStep(IMAGES_STEP, formData)).toEqual({ isValid: true, errors: {} })
    expect(buildCarListingPayload(formData, []).images).toBeUndefined()
  })

  it('WANTED with 2 images sends both in order', () => {
    const formData = { ...base(), dealType: 'WANTED' as const, images: [localImage(1), localImage(2)], existingImages: [] }
    expect(validateCarStep(IMAGES_STEP, formData).isValid).toBe(true)
    expect(buildCarListingPayload(formData, TWO_URLS).images).toEqual(TWO_URLS)
  })

  it.each(['SALE', 'RENTAL'] as const)('%s with 0 images is blocked with the images message', (dealType) => {
    const result = validateCarStep(IMAGES_STEP, { ...base(), dealType, images: [], existingImages: [] })
    expect(result.isValid).toBe(false)
    expect(result.errors.images).toBe('يجب إضافة صورة واحدة على الأقل للإعلان')
  })

  it('edit: WANTED with no kept or new images passes', () => {
    const formData = { ...base(), dealType: 'WANTED' as const, editMode: true, images: [], existingImages: [] }
    expect(validateCarStep(IMAGES_STEP, formData).isValid).toBe(true)
  })

  it('WANTED above the section maximum is blocked', () => {
    const images = Array.from({ length: MAX_IMAGES_BY_SECTION.cars + 1 }, (_, i) => localImage(i))
    expect(validateCarStep(IMAGES_STEP, { ...base(), dealType: 'WANTED', images, existingImages: [] }).isValid).toBe(false)
  })
})

describe('G26 equipment: WANTED images optional, other deal types need at least 1', () => {
  const excavator: EquipmentType = 'EXCAVATOR'
  const base = () => ({ ...useEquipmentWizardStore.getState().formData, equipmentType: excavator })

  it('WANTED with 0 images passes the images step and sends no images', () => {
    const formData = { ...base(), dealType: 'WANTED' as const, images: [], existingImages: [] }
    expect(validateEquipmentStep(IMAGES_STEP, formData)).toEqual({ isValid: true, errors: {} })
    expect(buildEquipmentListingPayload(formData, []).images).toBeUndefined()
  })

  it('WANTED with 2 images sends both in order', () => {
    const formData = { ...base(), dealType: 'WANTED' as const, images: [localImage(1), localImage(2)], existingImages: [] }
    expect(validateEquipmentStep(IMAGES_STEP, formData).isValid).toBe(true)
    expect(buildEquipmentListingPayload(formData, TWO_URLS).images).toEqual(TWO_URLS)
  })

  it.each(['SALE', 'RENTAL'] as const)('%s with 0 images is blocked with the images message', (dealType) => {
    const result = validateEquipmentStep(IMAGES_STEP, { ...base(), dealType, images: [], existingImages: [] })
    expect(result.isValid).toBe(false)
    expect(result.errors.images).toBe('يجب إضافة صورة واحدة على الأقل للمعدة')
  })

  it('edit: WANTED with no kept or new images passes', () => {
    const formData = { ...base(), dealType: 'WANTED' as const, editMode: true, images: [], existingImages: [] }
    expect(validateEquipmentStep(IMAGES_STEP, formData).isValid).toBe(true)
  })
})

describe('G26 parts: WANTED images optional, SALE needs at least 1', () => {
  const base = () => usePartWizardStore.getState().formData

  it('WANTED with 0 images passes the images step and sends no images', () => {
    const formData = { ...base(), dealType: 'WANTED' as const, images: [], existingImages: [] }
    expect(validatePartStep(IMAGES_STEP, formData)).toEqual({ isValid: true, errors: {} })
    expect(buildPartListingPayload(formData, []).images).toBeUndefined()
  })

  it('WANTED with 2 images sends both in order', () => {
    const formData = { ...base(), dealType: 'WANTED' as const, images: [localImage(1), localImage(2)], existingImages: [] }
    expect(validatePartStep(IMAGES_STEP, formData).isValid).toBe(true)
    expect(buildPartListingPayload(formData, TWO_URLS).images).toEqual(TWO_URLS)
  })

  it('SALE with 0 images is blocked with the images message', () => {
    const result = validatePartStep(IMAGES_STEP, { ...base(), dealType: 'SALE', images: [], existingImages: [] })
    expect(result.isValid).toBe(false)
    expect(result.errors.images).toBe('يجب إضافة صورة واحدة على الأقل')
  })

  it('edit: WANTED with no kept or new images passes; SALE with one kept image passes', () => {
    expect(
      validatePartStep(IMAGES_STEP, { ...base(), dealType: 'WANTED', editMode: true, images: [], existingImages: [] }).isValid,
    ).toBe(true)
    expect(
      validatePartStep(IMAGES_STEP, {
        ...base(),
        dealType: 'SALE',
        editMode: true,
        images: [],
        existingImages: [{ id: 'img-1', url: TWO_URLS[0] }],
      }).isValid,
    ).toBe(true)
  })

  it('WANTED above the section maximum is blocked', () => {
    const images = Array.from({ length: MAX_IMAGES_BY_SECTION.parts + 1 }, (_, i) => localImage(i))
    expect(validatePartStep(IMAGES_STEP, { ...base(), dealType: 'WANTED', images, existingImages: [] }).isValid).toBe(false)
  })
})
