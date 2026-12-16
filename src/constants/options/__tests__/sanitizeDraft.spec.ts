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
      dealType: 'RENTAL',
    })
    expect(result.bodyType).toBe('')
    expect(result.cancellationPolicy).toBe('')
    expect(result.driveType).toBe('4WD')
    expect(result.fuelType).toBe('PETROL')
    expect(result.dealType).toBe('RENTAL')

    const invalidCar = sanitizeCarDraftForm({ dealType: 'INVALID' })
    expect(invalidCar.dealType).toBe('')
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
        dealType: 'INVALID',
        equipmentType: 'EXCAVATOR',
        condition: 'BROKEN',
      }),
    ).toEqual({
      dealType: '',
      equipmentType: 'EXCAVATOR',
      condition: '',
    })

    expect(
      sanitizePartDraftForm({
        dealType: 'RENTAL',
        partCategory: 'INVALID',
        condition: 'NEW',
      }),
    ).toEqual({
      dealType: '',
      partCategory: '',
      condition: 'NEW',
    })

    expect(
      sanitizeBusDraftForm({
        dealType: 'SALE',
        hasContract: true,
        busType: 'INVALID_BUS',
        condition: 'USED',
        fuelType: 'DIESEL',
        transmission: 'MANUAL',
      }),
    ).toMatchObject({
      dealType: 'SALE',
      hasContract: true,
      busType: '',
    })

    expect(
      sanitizeBusDraftForm({
        dealType: 'RENTAL',
        hasContract: true,
        busType: 'MINI_BUS',
      }),
    ).toMatchObject({
      dealType: 'RENTAL',
      hasContract: false,
      busType: 'MINI_BUS',
    })

    expect(
      sanitizeBusDraftForm({
        dealType: 'WANTED',
        hasContract: true,
      }),
    ).toMatchObject({
      dealType: '',
      hasContract: false,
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

  it('strips legacy listingType and busListingType keys from drafts', () => {
    const carWithLegacy = sanitizeCarDraftForm({
      listingType: 'SALE',
    } as Record<string, unknown>)
    expect('listingType' in carWithLegacy).toBe(false)
    expect(carWithLegacy.dealType).toBeUndefined()

    const busWithLegacy = sanitizeBusDraftForm({
      busListingType: 'BUS_SALE',
    } as Record<string, unknown>)
    expect('busListingType' in busWithLegacy).toBe(false)
    expect(busWithLegacy.dealType).toBeUndefined()
    expect(busWithLegacy.hasContract).toBe(false)
  })
})
