import { EMPTY_OPERATOR_FORM, readOldOperatorDraft } from '../../../../store/operatorWizardStore'
import type { OperatorFormData } from '../../../../types/operatorForm.types'
import { operatorListingToFormData } from '../../../../utils/listing-forms/operatorListingToFormData'
import { specRows } from '../../form/specRows'
import { changedSteps } from '../../save/changes'
import { validateAllSteps, validateStep } from '../../validateStep'
import { mapOperatorBackendErrors } from './backendErrors'
import { OPERATOR_FORM } from './definition'
import { buildOperatorEditPayload, buildOperatorPayload } from './payload'
import { OPERATOR_SECTION } from './section'

const portrait = { uri: 'file://me.jpg', isPortrait: true }
const licence = { uri: 'file://licence.jpg' }

const card: OperatorFormData = {
  ...EMPTY_OPERATOR_FORM,
  operatorType: 'OPERATOR',
  title: 'مشغل حفار خبرة 8 سنوات',
  description: 'عملت في مشاريع طرق وحفر أساسات',
  experienceYears: '8',
  equipmentTypes: ['EXCAVATOR', 'LOADER'],
  certifications: ['رخصة قيادة ثقيلة'],
  images: [portrait, licence],
  dailyRate: '30',
  governorateId: 1,
  wilayaId: 2,
}

const errorsOf = (step: number, change: Partial<OperatorFormData>) =>
  validateStep(OPERATOR_FORM, step, { ...card, ...change }).errors

describe('operator card rules', () => {
  it('accepts a complete card whose pictures are not uploaded yet', () => {
    expect(validateAllSteps(OPERATOR_FORM, card)).toEqual({ isValid: true, invalidStep: null, errors: {} })
  })

  it('asks for a role, a title and a few words, and takes zero years of experience', () => {
    expect(errorsOf(1, { operatorType: '', title: 'حفر', description: 'قصير' })).toEqual({
      operatorType: 'اختر دورك',
      title: 'يجب أن يكون العنوان 5 أحرف على الأقل',
      description: 'يجب أن يكون الوصف 10 أحرف على الأقل',
    })
    expect(errorsOf(1, { experienceYears: '0' })).toEqual({})
    expect(errorsOf(1, { experienceYears: '' })).toEqual({ experienceYears: 'أدخل سنوات الخبرة' })
    expect(errorsOf(1, { experienceYears: '2.5' })).toHaveProperty('experienceYears')
  })

  it('asks for a machine and a licence, a pictured one being enough', () => {
    expect(Object.keys(errorsOf(2, { equipmentTypes: [], certifications: [], images: [portrait] })).sort()).toEqual([
      'certifications',
      'equipmentTypes',
    ])
    expect(errorsOf(2, { certifications: [] })).toEqual({})
  })

  it('takes either rate, and refuses one below a rial', () => {
    expect(Object.keys(errorsOf(3, { dailyRate: '' })).sort()).toEqual(['dailyRate', 'hourlyRate'])
    expect(errorsOf(3, { dailyRate: '', hourlyRate: '5' })).toEqual({})
    expect(errorsOf(3, { hourlyRate: '0' })).toHaveProperty('hourlyRate')
  })

  it('marks neither rate as required on its own', () => {
    const required = OPERATOR_SECTION.required(3, card)

    expect(required).not.toContain('dailyRate')
    expect(required).not.toContain('hourlyRate')
    expect(required).toEqual(expect.arrayContaining(['governorateId', 'wilayaId']))
  })
})

describe('what a card sends', () => {
  const urls = ['https://files/me.jpg', 'https://files/licence.jpg']

  it('saves the owner picture and puts the pictured licences after the written ones', () => {
    const payload = buildOperatorPayload({ ...card, operationId: 'op-key' }, urls)

    expect(payload).toMatchObject({
      profileImageUrl: urls[0],
      certifications: ['رخصة قيادة ثقيلة', urls[1]],
      experienceYears: 8,
      dailyRate: 30,
      operationId: 'op-key',
      currency: 'OMR',
    })
    expect(payload).not.toHaveProperty('images')
    expect(payload.hourlyRate).toBeUndefined()
  })

  it('sends an emptied picture and rate as empty, with the version it opened', () => {
    const opened = { ...card, hourlyRate: '5', version: 3 }
    const payload = buildOperatorEditPayload({ ...opened, hourlyRate: '', images: [licence] }, [urls[1]], opened)

    expect(payload).toMatchObject({ profileImageUrl: null, hourlyRate: null, version: 3 })
  })

  it('says which step changed, for the owner picture and the licences apart', () => {
    expect(changedSteps(card, card, OPERATOR_FORM)).toEqual([])
    expect(changedSteps({ ...card, images: [licence] }, card, OPERATOR_FORM)).toEqual([1])
    expect(changedSteps({ ...card, images: [portrait] }, card, OPERATOR_FORM)).toEqual([2])
    expect(changedSteps({ ...card, dailyRate: '35' }, card, OPERATOR_FORM)).toEqual([3])
  })

  it('puts a refused picture under the picture', () => {
    const result = mapOperatorBackendErrors({ fieldErrors: [{ field: 'profileImageUrl', code: 'INVALID_FORMAT' }] })

    expect(result.fieldErrors).toHaveProperty('profileImageUrl')
    expect(result.firstInvalidStep).toBe(1)
  })
})

describe('a card read back', () => {
  it('separates pictured licences from written ones and keeps their saved addresses', () => {
    const form = operatorListingToFormData({
      id: 'op-1',
      userId: 'u1',
      operatorType: 'DRIVER',
      title: 'سائق',
      description: 'وصف',
      isAvailableForWork: true,
      experienceYears: 0,
      dailyRate: 25,
      profileImageUrl: 'https://files/me.jpg',
      certifications: ['رخصة قيادة', '/uploads/licence.jpg'],
      version: 2,
    })

    expect(form).toMatchObject({ experienceYears: '0', dailyRate: '25', hourlyRate: '', version: 2 })
    expect(form.certifications).toEqual(['رخصة قيادة'])
    expect(form.images.map((photo) => [photo.uploadedUrl, photo.isPortrait ?? false])).toEqual([
      ['https://files/me.jpg', true],
      ['/uploads/licence.jpg', false],
    ])
    expect(buildOperatorPayload(form, form.images.map((photo) => photo.uploadedUrl!)).certifications).toEqual([
      'رخصة قيادة',
      '/uploads/licence.jpg',
    ])
  })

  it('reads a draft an earlier build saved, pictures and all', () => {
    const saved = {
      currentStep: 2,
      formData: {
        title: 'مشغل لودر',
        profileImageUrl: 'https://files/me.jpg',
        certifications: ['https://files/a.jpg', 'رخصة'],
        currency: 'OMR',
      },
    }

    expect(readOldOperatorDraft(saved)).toEqual({
      currentStep: 2,
      isDraft: true,
      formData: {
        title: 'مشغل لودر',
        certifications: ['رخصة'],
        images: [
          { uri: 'https://files/me.jpg', uploadedUrl: 'https://files/me.jpg', isPortrait: true },
          { uri: 'https://files/a.jpg', uploadedUrl: 'https://files/a.jpg' },
        ],
      },
    })
  })

  it('leaves a draft of this build as it is', () => {
    const saved = { currentStep: 1, formData: card }

    expect(readOldOperatorDraft(saved)).toBe(saved)
  })

  it('lists the licences in the review, counting the pictured ones', () => {
    const [, equipmentStep] = OPERATOR_SECTION.steps

    expect(specRows(equipmentStep, card)).toEqual(
      expect.arrayContaining([{ label: 'الرخص والشهادات', value: 'رخصة قيادة ثقيلة، صورة واحدة', isWide: true }]),
    )
  })

  it('names every chosen machine in the review', () => {
    const [, equipmentStep] = OPERATOR_SECTION.steps

    expect(specRows(equipmentStep, { ...card, equipmentTypes: ['EXCAVATOR', 'CRANE'] })[0].value).toBe('حفار، رافعة / كرين')
  })
})
