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

function keepIfInSet<T>(value: T, allowed: Set<string>, fallback: T): T {
  if (typeof value !== 'string' || value.length === 0) return value
  return allowed.has(value) ? value : fallback
}

export function sanitizeCarDraftForm<T extends Record<string, unknown>>(form: T): T {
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

export function sanitizeServiceDraftForm<T extends Record<string, unknown>>(form: T): T {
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

export function sanitizeEquipmentDraftForm<T extends Record<string, unknown>>(form: T): T {
  if (!form || typeof form !== 'object') return form
  return {
    ...form,
    listingType: keepIfInSet(form.listingType, EQUIPMENT_LISTING_TYPE_SET, ''),
    equipmentType: keepIfInSet(form.equipmentType, EQUIPMENT_TYPE_SET, ''),
    condition: keepIfInSet(form.condition, ITEM_CONDITION_SET, ''),
  }
}

export function sanitizePartDraftForm<T extends Record<string, unknown>>(form: T): T {
  if (!form || typeof form !== 'object') return form
  return {
    ...form,
    partCategory: keepIfInSet(form.partCategory, PART_CATEGORY_SET, ''),
    condition: keepIfInSet(form.condition, PART_CONDITION_SET, ''),
  }
}

export function sanitizeBusDraftForm<T extends Record<string, unknown>>(form: T): T {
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

export function sanitizeOperatorDraftForm<T extends Record<string, unknown>>(form: T): T {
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
