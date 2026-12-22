import { createHash } from 'crypto'
import { readFileSync } from 'fs'
import { join } from 'path'
import contract from '../options-contract.json'
import { DEAL_TYPE_BY_SECTION, getBusDealFilterOptions, getDealTypeLabel } from '../dealType'
import {
  BODY_TYPES,
  BROWSE_BODY_TYPES,
  CANCELLATION_POLICIES,
  CAR_DEAL_TYPES,
  DRIVE_TYPES,
  FUEL_TYPES,
  TRANSMISSION_TYPES,
} from '../../cars'
import { EQUIPMENT_CONDITIONS } from '../../equipment'
import { EQUIPMENT_MAKES } from '../../equipmentMakes'
import {
  COMMON_SPECIALIZATIONS,
  SERVICE_SPECIALIZATION_LABELS,
  getServiceSpecializationLabel,
} from '../../services'
import { OPERATOR_AVAILABILITY_LABELS, operatorAvailabilityLabel } from '../../operators'

describe('options-contract.json (v3) parity with mobile option lists', () => {
  it('contract version is 3 and excludes CONVERTIBLE', () => {
    expect(contract.version).toBe(3)
    expect(contract.bodyType).not.toContain('CONVERTIBLE')
    expect(BODY_TYPES.map((b) => b.value)).toEqual(contract.bodyType)
    expect(BROWSE_BODY_TYPES.map((b) => b.value)).toEqual(contract.bodyType)
  })

  it('cars option lists match contract values and Arabic labels', () => {
    expect(DRIVE_TYPES.map((d) => d.value)).toEqual(contract.driveType)
    expect(CANCELLATION_POLICIES.map((c) => c.value)).toEqual(contract.cancellationPolicy)
    expect(FUEL_TYPES.map((f) => f.value)).toEqual(contract.fuelType)
    expect(TRANSMISSION_TYPES.map((t) => t.value)).toEqual(contract.transmission)
    expect(CAR_DEAL_TYPES.map((l) => l.value)).toEqual(contract.dealType)
    expect(DEAL_TYPE_BY_SECTION).toEqual(contract.dealTypeBySection)

    const bodyLabels: Record<string, string> = contract.labels.bodyType
    for (const item of BODY_TYPES) {
      expect(item.label).toBe(bodyLabels[item.value])
    }
  })

  it('equipment makes and conditions match contract', () => {
    expect(EQUIPMENT_MAKES.map((m) => m.key)).toEqual(contract.equipmentMake)
    expect(new Set(EQUIPMENT_CONDITIONS.map((c) => c.id))).toEqual(new Set(contract.itemCondition))
  })

  it('service specializations use stable English keys and Arabic labels from contract', () => {
    expect(Object.keys(COMMON_SPECIALIZATIONS).sort()).toEqual(
      Object.keys(contract.serviceSpecializations).sort(),
    )
    for (const [serviceType, keys] of Object.entries(contract.serviceSpecializations)) {
      expect(COMMON_SPECIALIZATIONS[serviceType]).toEqual(keys)
      for (const key of keys) {
        expect(SERVICE_SPECIALIZATION_LABELS[key]).toBeTruthy()
        expect(getServiceSpecializationLabel(key)).toBe(
          contract.labels.serviceSpecializations[key as keyof typeof contract.labels.serviceSpecializations],
        )
      }
    }
  })

  it('bus sale-with-contract labels come from contract.labels.busContract', () => {
    const fromContract = contract.labels.busContract.SALE_WITH_CONTRACT
    expect(getDealTypeLabel('SALE', true)).toBe(fromContract)
    expect(getBusDealFilterOptions().find((o) => o.id === 'SALE_WITH_CONTRACT')?.label).toBe(fromContract)
  })

  it('is the server main copy (souqOneOm 2c95e8a; Mobile CI also checks it against live main)', () => {
    const bytes = readFileSync(join(__dirname, '..', 'options-contract.json'))
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(
      'b3cb4e0e9ff33159ec77d4453300221dbba93caf8fe0faa9f6a0f2135cc5dd27'
    )
  })

  it('operator availability labels come from the contract (v3)', () => {
    expect(OPERATOR_AVAILABILITY_LABELS).toEqual({ AVAILABLE: 'متاح للعمل الآن', UNAVAILABLE: 'غير متاح حالياً' })
    expect(operatorAvailabilityLabel(true)).toBe(contract.labels.operatorAvailability.AVAILABLE)
    expect(operatorAvailabilityLabel(false)).toBe(contract.labels.operatorAvailability.UNAVAILABLE)
  })
})
