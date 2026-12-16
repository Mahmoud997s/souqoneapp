import contract from './options-contract.json'
import { DEAL_TYPE_BY_SECTION, DealType, isSectionDealType } from './dealType'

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

function keepIfInSet<T extends string>(value: T, allowed: Set<string>): T | ''
function keepIfInSet<T extends string>(
  value: T | null | undefined,
  allowed: Set<string>,
): T | '' | null | undefined
function keepIfInSet(
  value: string | null | undefined,
  allowed: Set<string>,
): string | null | undefined {
  if (typeof value !== 'string' || value.length === 0) return value
  return allowed.has(value) ? value : ''
}

function keepSectionDealType(
  section: keyof typeof DEAL_TYPE_BY_SECTION,
  value: DealType | '',
): DealType | ''
function keepSectionDealType(
  section: keyof typeof DEAL_TYPE_BY_SECTION,
  value: string | null | undefined,
): DealType | '' | null | undefined
function keepSectionDealType(
  section: keyof typeof DEAL_TYPE_BY_SECTION,
  value: string | null | undefined,
): DealType | '' | null | undefined {
  if (value === undefined || value === null || value === '') return value
  return isSectionDealType(section, value) ? value : ''
}

export interface LegacyDealFields {
  listingType?: unknown
  busListingType?: unknown
}

function stripLegacyDealFields<T extends LegacyDealFields>(
  form: T,
): Omit<T, 'listingType' | 'busListingType'> {
  const { listingType: _listingType, busListingType: _busListingType, ...rest } = form
  return rest
}

export interface CarDraftFields extends LegacyDealFields {
  bodyType?: string | null
  driveType?: string | null
  cancellationPolicy?: string | null
  fuelType?: string | null
  transmission?: string | null
  condition?: string | null
  dealType?: string | null
}

export function sanitizeCarDraftForm<T extends CarDraftFields>(form: T) {
  if (!form || typeof form !== 'object') return form
  const clean = stripLegacyDealFields(form)
  return {
    ...clean,
    bodyType: keepIfInSet(form.bodyType, BODY_TYPE_SET),
    driveType: keepIfInSet(form.driveType, DRIVE_TYPE_SET),
    cancellationPolicy: keepIfInSet(form.cancellationPolicy, CANCELLATION_POLICY_SET),
    fuelType: keepIfInSet(form.fuelType, FUEL_TYPE_SET),
    transmission: keepIfInSet(form.transmission, TRANSMISSION_SET),
    condition: keepIfInSet(form.condition, ITEM_CONDITION_SET),
    dealType: keepSectionDealType('cars', form.dealType),
  }
}

export interface ServiceDraftFields extends LegacyDealFields {
  serviceType?: string | null
  providerType?: string | null
  specializations?: string[]
}

export function sanitizeServiceDraftForm<T extends ServiceDraftFields>(form: T) {
  if (!form || typeof form !== 'object') return form
  const allowedSpecs =
    form.serviceType && SERVICE_SPECIALIZATIONS_BY_TYPE[form.serviceType]
      ? SERVICE_SPECIALIZATIONS_BY_TYPE[form.serviceType]
      : ALL_SERVICE_SPECIALIZATIONS_SET
  const clean = stripLegacyDealFields(form)
  return {
    ...clean,
    serviceType: keepIfInSet(form.serviceType, SERVICE_TYPE_SET),
    providerType: keepIfInSet(form.providerType, PROVIDER_TYPE_SET),
    specializations: Array.isArray(form.specializations)
      ? form.specializations.filter((s) => allowedSpecs.has(s))
      : form.specializations,
  }
}

export interface EquipmentDraftFields extends LegacyDealFields {
  dealType?: string | null
  equipmentType?: string | null
  condition?: string | null
}

export function sanitizeEquipmentDraftForm<T extends EquipmentDraftFields>(form: T) {
  if (!form || typeof form !== 'object') return form
  const clean = stripLegacyDealFields(form)
  return {
    ...clean,
    dealType: keepSectionDealType('equipment', form.dealType),
    equipmentType: keepIfInSet(form.equipmentType, EQUIPMENT_TYPE_SET),
    condition: keepIfInSet(form.condition, ITEM_CONDITION_SET),
  }
}

export interface PartDraftFields extends LegacyDealFields {
  partCategory?: string | null
  dealType?: string | null
  condition?: string | null
}

export function sanitizePartDraftForm<T extends PartDraftFields>(form: T) {
  if (!form || typeof form !== 'object') return form
  const clean = stripLegacyDealFields(form)
  return {
    ...clean,
    partCategory: keepIfInSet(form.partCategory, PART_CATEGORY_SET),
    dealType: keepSectionDealType('parts', form.dealType),
    condition: keepIfInSet(form.condition, PART_CONDITION_SET),
  }
}

export interface BusDraftFields extends LegacyDealFields {
  dealType?: string | null
  hasContract?: boolean
  busType?: string | null
  condition?: string | null
  fuelType?: string | null
  transmission?: string | null
}

export function sanitizeBusDraftForm<T extends BusDraftFields>(form: T) {
  if (!form || typeof form !== 'object') return form
  const clean = stripLegacyDealFields(form)
  const dealType = keepSectionDealType('buses', form.dealType)
  return {
    ...clean,
    dealType,
    hasContract: dealType === 'SALE' ? Boolean(form.hasContract) : false,
    busType: keepIfInSet(form.busType, BUS_TYPE_SET),
    condition: keepIfInSet(form.condition, ITEM_CONDITION_SET),
    fuelType: keepIfInSet(form.fuelType, FUEL_TYPE_SET),
    transmission: keepIfInSet(form.transmission, TRANSMISSION_SET),
  }
}

export interface OperatorDraftFields extends LegacyDealFields {
  operatorType?: string | null
  equipmentTypes?: string[]
}

export function sanitizeOperatorDraftForm<T extends OperatorDraftFields>(form: T) {
  if (!form || typeof form !== 'object') return form
  const equipmentTypes = Array.isArray(form.equipmentTypes)
    ? form.equipmentTypes.filter((e): e is string => typeof e === 'string' && EQUIPMENT_TYPE_SET.has(e))
    : form.equipmentTypes
  const clean = stripLegacyDealFields(form)
  return {
    ...clean,
    operatorType: keepIfInSet(form.operatorType, OPERATOR_TYPE_SET),
    equipmentTypes,
  }
}
