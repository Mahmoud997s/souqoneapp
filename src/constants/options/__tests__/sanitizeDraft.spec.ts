import {
  sanitizeBusDraftForm,
  sanitizeCarDraftForm,
  sanitizeEquipmentDraftForm,
  sanitizeOperatorDraftForm,
  sanitizePartDraftForm,
  sanitizeServiceDraftForm,
} from '../sanitizeDraft'

describe('sanitizeDraft (TASK 2)', () => {
  it('drops non-contract car draft values (CONVERTIBLE, FREE, PICKUP) and keeps valid ones', () => {
    const result = sanitizeCarDraftForm({
      bodyType: 'CONVERTIBLE',
      driveType: '4WD',
      cancellationPolicy: 'FREE',
      fuelType: 'PETROL',
      transmission: 'AUTOMATIC',
      condition: 'USED',
      listingType: 'RENTAL',
    })
    expect(result.bodyType).toBe('')
    expect(result.cancellationPolicy).toBe('')
    expect(result.driveType).toBe('4WD')
    expect(result.fuelType).toBe('PETROL')
  })

  it('drops legacy Arabic service specializations and keeps valid English contract keys', () => {
    const result = sanitizeServiceDraftForm({
      serviceType: 'MAINTENANCE',
      providerType: 'WORKSHOP',
      specializations: ['تغيير زيت وفلاتر', 'OIL_AND_FILTERS', 'STEAM_WASH', 'أخرى'],
    })
    expect(result.specializations).toEqual(['OIL_AND_FILTERS'])
  })

  it('drops invalid values in equipment, parts, buses, and operators drafts', () => {
    expect(
      sanitizeEquipmentDraftForm({
        listingType: 'INVALID',
        equipmentType: 'EXCAVATOR',
        condition: 'BROKEN',
      }),
    ).toEqual({
      listingType: '',
      equipmentType: 'EXCAVATOR',
      condition: '',
    })

    expect(
      sanitizePartDraftForm({
        partCategory: 'INVALID',
        condition: 'NEW',
      }),
    ).toEqual({
      partCategory: '',
      condition: 'NEW',
    })

    expect(
      sanitizeBusDraftForm({
        busListingType: 'BUS_SALE',
        busType: 'INVALID_BUS',
        condition: 'USED',
        fuelType: 'DIESEL',
        transmission: 'MANUAL',
      }),
    ).toMatchObject({
      busListingType: 'BUS_SALE',
      busType: '',
    })

    expect(
      sanitizeOperatorDraftForm({
        operatorType: 'INVALID',
        equipmentTypes: ['EXCAVATOR', 'SPACESHIP'],
      }),
    ).toEqual({
      operatorType: '',
      equipmentTypes: ['EXCAVATOR'],
    })
  })
})
