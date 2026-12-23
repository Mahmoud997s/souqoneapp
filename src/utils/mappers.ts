import type { UnifiedCardItem } from '../types/unified-card.types'
import {
  formattedPriceOf,
  photoCountOf,
  photosOf,
  positiveAmount,
  priceFieldsOf,
  sellerFieldsOf,
  vehiclePriceFieldsOf,
} from './cardRow'
import { getEquipmentTypeLabel } from './equipment-mappers'
import { fieldsOf, flagField, numberField, textField, textListField, timeField, type Fields } from './fields'
import { PRICE_ON_REQUEST } from './numberFormat'
import { formatOmanLocation, getStrictGovernorate } from './omanLocationMapper'

/*
 * One mapper per section: the row the server sends in, the card's fields out. The rows come
 * from the section lists, the search, the favorites and the home, and differ a little between
 * them, so each field is checked here, once. A card reads its own fields only, never the row.
 */

export function resolveLocationGov(code: string | undefined): string {
  return getStrictGovernorate(code)
}

function placeName(place: unknown): string {
  const { nameAr, name } = fieldsOf(place)
  return textField(nameAr) ?? textField(name) ?? ''
}

/** Where the listing is, in Arabic: "governorate، wilaya", or the one of them that is known. */
export function formatLocation(row: object): string {
  const { governorateRef, wilayaRef, governorate, region, city } = fieldsOf(row)
  const wilaya = placeName(wilayaRef)
  if (!governorateRef) return formatOmanLocation(textField(governorate), textField(region) ?? textField(city)) || wilaya
  const name = placeName(governorateRef)
  return name && wilaya && name !== wilaya ? `${name}، ${wilaya}` : name || wilaya
}

/** What every section's row says in the same way. */
function sharedFields(row: Fields) {
  return {
    id: textField(row.id) ?? '',
    currency: textField(row.currency) ?? 'ر.ع',
    governorate: formatLocation(row),
    images: photosOf(row),
    imageCount: photoCountOf(row),
    ...sellerFieldsOf(row),
    status: textField(row.status),
    createdAt: timeField(row.createdAt),
  }
}

function vehicleFields(row: Fields) {
  return {
    ...vehiclePriceFieldsOf(row),
    dealType: textField(row.dealType),
    condition: textField(row.condition)?.toUpperCase(),
    make: textField(row.make),
    model: textField(row.model),
    year: numberField(row.year),
  }
}

export function mapListingToCard(listing: object): UnifiedCardItem {
  const row = fieldsOf(listing)
  return {
    ...sharedFields(row),
    ...vehicleFields(row),
    title: textField(row.title) ?? '',
    withDriver: row.withDriver === true,
    mileage: numberField(row.mileage),
    transmission: textField(row.transmission),
    fuelType: textField(row.fuelType),
    contactEntityType: 'LISTING',
    category: textField(row.category) ?? 'cars',
  }
}

export function mapServiceToCard(service: object): UnifiedCardItem {
  const row = fieldsOf(service)
  const price = positiveAmount(row.pricePerHour ?? row.price ?? row.priceFrom)
  const workingDays = textListField(row.workingDays)
  return {
    ...sharedFields(row),
    title: textField(row.serviceName) ?? textField(row.title) ?? '',
    price,
    priceTo: positiveAmount(row.priceTo),
    priceText: price === undefined ? PRICE_ON_REQUEST : undefined,
    providerType: textField(row.providerType),
    serviceType: textField(row.serviceType),
    isHomeService: row.isHomeService === true,
    workingHoursOpen: textField(row.workingHoursOpen),
    workingHoursClose: textField(row.workingHoursClose),
    workingDays: workingDays?.length ? workingDays : undefined,
    contactEntityType: 'CAR_SERVICE',
    category: 'services',
  }
}

export function mapPartToCard(part: object): UnifiedCardItem {
  const row = fieldsOf(part)
  const price = positiveAmount(row.price)
  const brand = textField(row.brand)
  return {
    ...sharedFields(row),
    title: textField(row.partName) ?? textField(row.title) ?? (brand ? `قطعة ${brand}` : 'قطعة غيار'),
    price,
    priceText: price === undefined ? PRICE_ON_REQUEST : undefined,
    isPriceNegotiable: row.isPriceNegotiable === true,
    dealType: textField(row.dealType),
    condition: textField(row.condition)?.toUpperCase(),
    partCategory: textField(row.partCategory) ?? textField(row.category),
    isOriginal: flagField(row.isOriginal),
    partNumber: textField(row.partNumber),
    compatibleMakes: textListField(row.compatibleMakes) ?? (brand ? [brand] : undefined),
    contactEntityType: 'SPARE_PART',
    category: 'parts',
  }
}

export function mapBusToCard(bus: object): UnifiedCardItem {
  const row = fieldsOf(bus)
  return {
    ...sharedFields(row),
    ...vehicleFields(row),
    title: textField(row.title) ?? textField(row.model) ?? textField(row.make) ?? 'حافلة',
    hasContract: row.hasContract === true,
    withDriver: row.withDriver === true,
    mileage: numberField(row.mileage),
    transmission: textField(row.transmission),
    capacity: numberField(row.capacity),
    contactEntityType: 'BUS_LISTING',
    category: 'buses',
  }
}

function equipmentTitle({ title, equipmentType, make, model, year }: Fields): string {
  const name = [equipmentType && getEquipmentTypeLabel(textField(equipmentType)), make, model, year].filter(Boolean).join(' ')
  return textField(title) ?? (name || 'إعلان معدة')
}

export function mapEquipmentToCard(equipment: object): UnifiedCardItem {
  const row = fieldsOf(equipment)
  return {
    ...sharedFields(row),
    ...vehicleFields(row),
    title: equipmentTitle(row),
    // Equipment comes with an operator where a car or a bus comes with a driver.
    withDriver: row.withOperator === true,
    hoursUsed: numberField(row.hoursUsed),
    equipmentType: textField(row.equipmentType),
    contactEntityType: 'EQUIPMENT_LISTING',
    category: 'equipment',
  }
}

export function mapOperatorToCard(operator: object): UnifiedCardItem {
  const row = fieldsOf(operator)
  return {
    ...sharedFields(row),
    ...priceFieldsOf(formattedPriceOf(row, { isOperator: true })),
    title: textField(row.title) ?? '',
    isPriceNegotiable: row.isPriceNegotiable === true,
    isFavorite: row.isFavorite === true,
    operatorType: textField(row.operatorType),
    experienceYears: positiveAmount(row.experienceYears),
    equipmentTypes: textListField(row.equipmentTypes),
    certificationCount: Array.isArray(row.certifications) ? row.certifications.length : undefined,
    profileImageUrl: textField(row.profileImageUrl),
    isOnline: (row.isOnline ?? fieldsOf(row.user).isOnline) === true,
    isAvailableForWork: flagField(row.isAvailableForWork),
    averageRating: numberField(row.averageRating),
    reviewCount: numberField(row.reviewCount),
    contactEntityType: 'OPERATOR_LISTING',
    entityKind: 'OPERATOR',
    category: 'operators',
  }
}
