import contract from './options-contract.json'

const BODY_TYPE_SET = new Set<string>(contract.bodyType)
const DRIVE_TYPE_SET = new Set<string>(contract.driveType)
const CANCELLATION_POLICY_SET = new Set<string>(contract.cancellationPolicy)
const FUEL_TYPE_SET = new Set<string>(contract.fuelType)
const TRANSMISSION_SET = new Set<string>(contract.transmission)
const ITEM_CONDITION_SET = new Set<string>(contract.itemCondition)
const LISTING_TYPE_SET = new Set<string>(contract.listingType)
const BUS_LISTING_TYPE_SET = new Set<string>(contract.busListingType)
const BUS_TYPE_SET = new Set<string>(contract.busType)
const EQUIPMENT_LISTING_TYPE_SET = new Set<string>(contract.equipmentListingType)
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

export interface CarDraftFields {
  bodyType?: string | null
  driveType?: string | null
  cancellationPolicy?: string | null
  fuelType?: string | null
  transmission?: string | null
  condition?: string | null
  listingType?: string | null
}

export function sanitizeCarDraftForm<T extends CarDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  return {
    ...form,
    bodyType: keepIfInSet(form.bodyType, BODY_TYPE_SET, ''),
    driveType: keepIfInSet(form.driveType, DRIVE_TYPE_SET, ''),
    cancellationPolicy: keepIfInSet(form.cancellationPolicy, CANCELLATION_POLICY_SET, ''),
    fuelType: keepIfInSet(form.fuelType, FUEL_TYPE_SET, ''),
    transmission: keepIfInSet(form.transmission, TRANSMISSION_SET, ''),
    condition: keepIfInSet(form.condition, ITEM_CONDITION_SET, ''),
    listingType: keepIfInSet(form.listingType, LISTING_TYPE_SET, 'SALE'),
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
  listingType?: string | null
  equipmentType?: string | null
  condition?: string | null
}

export function sanitizeEquipmentDraftForm<T extends EquipmentDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  return {
    ...form,
    listingType: keepIfInSet(form.listingType, EQUIPMENT_LISTING_TYPE_SET, ''),
    equipmentType: keepIfInSet(form.equipmentType, EQUIPMENT_TYPE_SET, ''),
    condition: keepIfInSet(form.condition, ITEM_CONDITION_SET, ''),
  }
}

export interface PartDraftFields {
  partCategory?: string | null
  condition?: string | null
}

export function sanitizePartDraftForm<T extends PartDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  return {
    ...form,
    partCategory: keepIfInSet(form.partCategory, PART_CATEGORY_SET, ''),
    condition: keepIfInSet(form.condition, PART_CONDITION_SET, ''),
  }
}

export interface BusDraftFields {
  busListingType?: string | null
  busType?: string | null
  condition?: string | null
  fuelType?: string | null
  transmission?: string | null
}

export function sanitizeBusDraftForm<T extends BusDraftFields>(form: T): T {
  if (!form || typeof form !== 'object') return form
  return {
    ...form,
    busListingType: keepIfInSet(form.busListingType, BUS_LISTING_TYPE_SET, ''),
    busType: keepIfInSet(form.busType, BUS_TYPE_SET, ''),
    condition: keepIfInSet(form.condition, ITEM_CONDITION_SET, ''),
    fuelType: keepIfInSet(form.fuelType, FUEL_TYPE_SET, ''),
    transmission: keepIfInSet(form.transmission, TRANSMISSION_SET, ''),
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
