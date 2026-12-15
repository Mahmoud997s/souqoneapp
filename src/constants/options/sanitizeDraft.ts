import contract from './options-contract.json'
import { DEAL_TYPE_BY_SECTION, isSectionDealType } from './dealType'

const BODY_TYPE_SET = new Set<string>(contract.bodyType)
const DRIVE_TYPE_SET = new Set<string>(contract.driveType)
const CANCELLATION_POLICY_SET = new Set<string>(contract.cancellationPolicy)
const FUEL_TYPE_SET = new Set<string>(contract.fuelType)
const TRANSMISSION_SET = new Set<string>(contract.transmission)
const ITEM_CONDITION_SET = new Set<string>(contract.itemCondition)
const BUS_TYPE_SET = new Set<string>(contract.busType)
const EQUIPMENT_TYPE_SET = new Set<string>(contract.equipmentType)
const PART_CATEGORY_SET = new Set<string>(contract.partCategory)
const PART_CONDITION_SET = new Set<string>(contract.partCondition)
const OPERATOR_TYPE_SET = new Set<string>(contract.operatorType)
const SERVICE_TYPE_SET = new Set<string>(contract.serviceType)
const PROVIDER_TYPE_SET = new Set<string>(contract.providerType)
const SERVICE_SPECIALIZATIONS_BY_TYPE: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(contract.serviceSpecializations).map(([k, list]) => [k, new Set<string>(list)]),
)
const ALL_SERVICE_SPECIALIZATIONS_SET = new Set<string>(
  Object.values(contract.serviceSpecializations).flat(),
)

function keepIfInSet<V extends string | null | undefined>(
  value: V,
  allowed: Set<string>,
  fallback: '' | 'SALE' | null,
): V {
  if (typeof value !== 'string' || value.length === 0) return value
  return (allowed.has(value) ? value : fallback) as V
}

function keepSectionDealType<V extends string | null | undefined>(
  section: keyof typeof DEAL_TYPE_BY_SECTION,
  value: V,
  fallback: '' | 'SALE',
): V {
  if (typeof value !== 'string' || value.length === 0) return value
  return (isSectionDealType(section, value) ? value : fallback) as V
}

function stripLegacyDealFields<T extends object>(form: T): T {
  const copy = { ...form } as Record<string, unknown>
  delete copy.listingType
  delete copy.busListingType
  return copy as T
}

export interface CarDraftFields {
  bodyType?: string | null
  driveType?: string | null
  cancellationPolicy?: string | null
  fuelType?: string | null
  transmission?: string | null
  condition?: string | null
  dealType?: string | null
}

export function sanitizeCarDraftForm<T extends CarDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  const clean = stripLegacyDealFields(form)
  return {
    ...clean,
    bodyType: keepIfInSet(clean.bodyType, BODY_TYPE_SET, ''),
    driveType: keepIfInSet(clean.driveType, DRIVE_TYPE_SET, ''),
    cancellationPolicy: keepIfInSet(clean.cancellationPolicy, CANCELLATION_POLICY_SET, ''),
    fuelType: keepIfInSet(clean.fuelType, FUEL_TYPE_SET, ''),
    transmission: keepIfInSet(clean.transmission, TRANSMISSION_SET, ''),
    condition: keepIfInSet(clean.condition, ITEM_CONDITION_SET, ''),
    dealType: keepSectionDealType('cars', clean.dealType, 'SALE'),
  }
}

export interface ServiceDraftFields {
  serviceType?: string | null
  providerType?: string | null
  specializations?: string[]
}

export function sanitizeServiceDraftForm<T extends ServiceDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  const serviceType = keepIfInSet(form.serviceType, SERVICE_TYPE_SET, '')
  const allowedSpecs =
    typeof serviceType === 'string' && serviceType && SERVICE_SPECIALIZATIONS_BY_TYPE[serviceType]
      ? SERVICE_SPECIALIZATIONS_BY_TYPE[serviceType]
      : ALL_SERVICE_SPECIALIZATIONS_SET
  const specializations = Array.isArray(form.specializations)
    ? form.specializations.filter((s): s is string => typeof s === 'string' && allowedSpecs.has(s))
    : form.specializations
  return {
    ...form,
    serviceType,
    providerType: keepIfInSet(form.providerType, PROVIDER_TYPE_SET, ''),
    specializations,
  }
}

export interface EquipmentDraftFields {
  dealType?: string | null
  equipmentType?: string | null
  condition?: string | null
}

export function sanitizeEquipmentDraftForm<T extends EquipmentDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  const clean = stripLegacyDealFields(form)
  return {
    ...clean,
    dealType: keepSectionDealType('equipment', clean.dealType, ''),
    equipmentType: keepIfInSet(clean.equipmentType, EQUIPMENT_TYPE_SET, ''),
    condition: keepIfInSet(clean.condition, ITEM_CONDITION_SET, ''),
  }
}

export interface PartDraftFields {
  partCategory?: string | null
  dealType?: string | null
  condition?: string | null
}

export function sanitizePartDraftForm<T extends PartDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  const clean = stripLegacyDealFields(form)
  return {
    ...clean,
    partCategory: keepIfInSet(clean.partCategory, PART_CATEGORY_SET, ''),
    dealType: keepSectionDealType('parts', clean.dealType, 'SALE'),
    condition: keepIfInSet(clean.condition, PART_CONDITION_SET, ''),
  }
}

export interface BusDraftFields {
  dealType?: string | null
  hasContract?: boolean
  busType?: string | null
  condition?: string | null
  fuelType?: string | null
  transmission?: string | null
}

export function sanitizeBusDraftForm<T extends BusDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  const clean = stripLegacyDealFields(form)
  const dealType = keepSectionDealType('buses', clean.dealType, '')
  return {
    ...clean,
    dealType,
    hasContract: dealType === 'SALE' ? Boolean(clean.hasContract) : false,
    busType: keepIfInSet(clean.busType, BUS_TYPE_SET, ''),
    condition: keepIfInSet(clean.condition, ITEM_CONDITION_SET, ''),
    fuelType: keepIfInSet(clean.fuelType, FUEL_TYPE_SET, ''),
    transmission: keepIfInSet(clean.transmission, TRANSMISSION_SET, ''),
  }
}

export interface OperatorDraftFields {
  operatorType?: string | null
  equipmentTypes?: string[]
}

export function sanitizeOperatorDraftForm<T extends OperatorDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  const equipmentTypes = Array.isArray(form.equipmentTypes)
    ? form.equipmentTypes.filter((e): e is string => typeof e === 'string' && EQUIPMENT_TYPE_SET.has(e))
    : form.equipmentTypes
  return {
    ...form,
    operatorType: keepIfInSet(form.operatorType, OPERATOR_TYPE_SET, ''),
    equipmentTypes,
  }
}
