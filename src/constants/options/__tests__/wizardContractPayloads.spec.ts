import contract from '../options-contract.json'
import {
  BODY_TYPES,
  CANCELLATION_POLICIES,
  CAR_LISTING_TYPES,
  DRIVE_TYPES,
  FUEL_TYPES,
  TRANSMISSION_TYPES,
} from '../../cars'
import { BUS_DEAL_TYPES, BUS_TYPES } from '../../buses'
import { EQUIPMENT_CATEGORIES, EQUIPMENT_CONDITIONS, EQUIPMENT_DEAL_TYPES } from '../../equipment'
import { getDealTypeOptions } from '../dealType'
import { EQUIPMENT_MAKES } from '../../equipmentMakes'
import { PART_CATEGORIES, PART_CONDITIONS } from '../../parts'
import { OPERATOR_ROLES } from '../../operators'
import { COMMON_SPECIALIZATIONS, PROVIDER_TYPES, SERVICE_TYPES } from '../../services'

describe('Wizard create & update payloads built from options-contract.json (all 6 sections)', () => {
  it('Cars create/update payload values are valid contract keys', () => {
    const createPayload = {
      dealType: CAR_LISTING_TYPES[1].value,
      bodyType: BODY_TYPES[0].value,
      driveType: DRIVE_TYPES[0].value,
      fuelType: FUEL_TYPES[0].value,
      transmission: TRANSMISSION_TYPES[0].value,
      cancellationPolicy: CANCELLATION_POLICIES[0].value,
    }
    const updatePayload = {
      bodyType: BODY_TYPES[1].value,
      cancellationPolicy: CANCELLATION_POLICIES[2].value,
    }
    expect(contract.dealTypeBySection.cars).toContain(createPayload.dealType)
    expect(contract.bodyType).toContain(createPayload.bodyType)
    expect(contract.bodyType).toContain(updatePayload.bodyType)
    expect(contract.driveType).toContain(createPayload.driveType)
    expect(contract.fuelType).toContain(createPayload.fuelType)
    expect(contract.transmission).toContain(createPayload.transmission)
    expect(contract.cancellationPolicy).toContain(createPayload.cancellationPolicy)
    expect(contract.cancellationPolicy).toContain(updatePayload.cancellationPolicy)
  })

  it('Buses create/update payload values are valid contract keys', () => {
    const createPayload = {
      dealType: BUS_DEAL_TYPES[0].id,
      busType: BUS_TYPES[0].id,
    }
    const updatePayload = { busType: BUS_TYPES[3].id }
    expect(contract.dealTypeBySection.buses).toContain(createPayload.dealType)
    expect(contract.busType).toContain(createPayload.busType)
    expect(contract.busType).toContain(updatePayload.busType)
  })

  it('Equipment create/update payload values are valid contract keys', () => {
    const createPayload = {
      dealType: EQUIPMENT_DEAL_TYPES[0].key,
      equipmentType: EQUIPMENT_CATEGORIES[0].key,
      make: EQUIPMENT_MAKES[0].key,
      condition: EQUIPMENT_CONDITIONS[0].id,
    }
    const updatePayload = { make: EQUIPMENT_MAKES[1].key }
    expect(contract.dealTypeBySection.equipment).toContain(createPayload.dealType)
    expect(contract.equipmentType).toContain(createPayload.equipmentType)
    expect(contract.equipmentMake).toContain(createPayload.make)
    expect(contract.equipmentMake).toContain(updatePayload.make)
    expect(contract.itemCondition).toContain(createPayload.condition)
  })

  it('Parts create/update payload values are valid contract keys', () => {
    const partDealTypes = getDealTypeOptions('parts')
    const createPayload = {
      dealType: partDealTypes[0].value,
      partCategory: PART_CATEGORIES[0].id,
      condition: PART_CONDITIONS[0].id,
    }
    const updatePayload = { condition: PART_CONDITIONS[1].id }
    expect(contract.dealTypeBySection.parts).toContain(createPayload.dealType)
    expect(contract.partCategory).toContain(createPayload.partCategory)
    expect(contract.partCondition).toContain(createPayload.condition)
    expect(contract.partCondition).toContain(updatePayload.condition)
  })

  it('Operators create/update payload values are valid contract keys', () => {
    const createPayload = {
      operatorType: OPERATOR_ROLES[0].id,
      equipmentTypes: [EQUIPMENT_CATEGORIES[0].key],
    }
    const updatePayload = { operatorType: OPERATOR_ROLES[1].id }
    expect(contract.operatorType).toContain(createPayload.operatorType)
    expect(contract.operatorType).toContain(updatePayload.operatorType)
    expect(contract.equipmentType).toContain(createPayload.equipmentTypes[0])
  })

  it('Services create/update payload values use English specialization keys from contract', () => {
    const serviceType = SERVICE_TYPES[0].id as keyof typeof contract.serviceSpecializations
    const createPayload = {
      serviceType,
      providerType: PROVIDER_TYPES[0].id,
      specializations: [COMMON_SPECIALIZATIONS[serviceType][0]],
    }
    const updatePayload = {
      specializations: [COMMON_SPECIALIZATIONS[serviceType][1]],
    }
    expect(contract.serviceType).toContain(createPayload.serviceType)
    expect(contract.providerType).toContain(createPayload.providerType)
    expect(contract.serviceSpecializations[serviceType]).toContain(createPayload.specializations[0])
    expect(contract.serviceSpecializations[serviceType]).toContain(updatePayload.specializations[0])
  })
})
