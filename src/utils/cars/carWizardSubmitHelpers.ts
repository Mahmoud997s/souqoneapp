import { CarFormData, CarFormField } from '../../types/carForm.types'
import { DealType, isSectionDealType } from '../../constants/options/dealType'

export interface CarBackendPayload {
  title: string
  description: string
  dealType: DealType
  condition?: 'USED' | 'NEW' | 'LIKE_NEW'
  year?: number
  mileage?: number
  fuelType?: string
  transmission?: string
  bodyType?: string
  exteriorColor?: string
  interior?: string
  engineSize?: string
  horsepower?: number
  doors?: number
  seats?: number
  driveType?: string
  features?: string[]
  isPriceNegotiable: boolean
  whatsappEnabled: boolean
  governorateId?: number
  wilayaId?: number
  latitude?: number
  longitude?: number
  brandId?: string
  carModelId?: string
  carTrimId?: string
  version?: number
  operationId?: string
  images?: string[]
  price?: number
  dailyPrice?: number
  monthlyPrice?: number
  withDriver?: boolean
  depositAmount?: number
  minRentalDays?: number
  kmLimitPerDay?: number
  cancellationPolicy?: string
  deliveryAvailable?: boolean
  insuranceIncluded?: boolean
}

/** A typed amount, or nothing when the box is empty or holds no number. */
function numberOrUndefined(text: string | undefined): number | undefined {
  return text && !isNaN(Number(text)) ? Number(text) : undefined
}

/**
 * What the form holds, named and typed as the server receives it. The validator reads this while
 * the form is still being filled, and the publish payload is made from it.
 */
export function toCarValues(formData: Partial<CarFormData>) {
  const values: Omit<CarBackendPayload, 'dealType'> & { dealType?: DealType | '' } = {
    title: formData.title?.trim() ?? '',
    description: formData.description?.trim() ?? '',
    dealType: formData.dealType,
    condition:
      formData.condition === 'USED' || formData.condition === 'NEW' || formData.condition === 'LIKE_NEW'
        ? formData.condition
        : undefined,

    year: formData.year ? Number(formData.year) : undefined,
    mileage:
      formData.condition === 'NEW'
        ? 0
        : formData.mileage
        ? Number(formData.mileage)
        : undefined,
    fuelType: formData.fuelType || undefined,
    transmission: formData.transmission || undefined,
    bodyType: formData.bodyType || undefined,
    exteriorColor: formData.exteriorColor || undefined,
    interior: formData.interior || undefined,
    engineSize: formData.engineSize || undefined,
    horsepower: formData.horsepower ? Number(formData.horsepower) : undefined,
    doors: formData.doors ? Number(formData.doors) : undefined,
    seats: formData.seats ? Number(formData.seats) : undefined,
    driveType: formData.driveType || undefined,
    features: formData.features && formData.features.length > 0 ? formData.features : undefined,

    isPriceNegotiable: formData.isPriceNegotiable === true,
    whatsappEnabled: formData.whatsappEnabled === true,

    governorateId: formData.governorateId ? Number(formData.governorateId) : undefined,
    wilayaId: formData.wilayaId ? Number(formData.wilayaId) : undefined,
    latitude: formData.latitude || undefined,
    longitude: formData.longitude || undefined,

    brandId: formData.brandId,
    carModelId: formData.carModelId,
    carTrimId: formData.carTrimId || undefined,
  }

  if (formData.dealType === 'SALE') {
    values.price = numberOrUndefined(formData.price)
  } else if (formData.dealType === 'RENTAL') {
    values.price = 0 // Required by backend even for rentals
    values.dailyPrice = numberOrUndefined(formData.dailyPrice)
    values.monthlyPrice = numberOrUndefined(formData.monthlyPrice)
    values.withDriver = formData.withDriver
    values.depositAmount = numberOrUndefined(formData.depositAmount)
    values.minRentalDays = numberOrUndefined(formData.minRentalDays)
    values.kmLimitPerDay = numberOrUndefined(formData.kmLimitPerDay)
    values.cancellationPolicy = formData.cancellationPolicy || undefined
    values.deliveryAvailable = formData.deliveryAvailable
    values.insuranceIncluded = formData.insuranceIncluded
  } else if (formData.dealType === 'WANTED') {
    values.price = numberOrUndefined(formData.price) ?? 0
  }

  return values
}

/** The payload of a change: the server empties a field sent as null. */
export type CarEditPayload = { [Key in keyof CarBackendPayload]?: CarBackendPayload[Key] | null }

/** The fields the server takes as null. */
const CLEARABLE = [
  'mileage',
  'fuelType',
  'transmission',
  'bodyType',
  'exteriorColor',
  'interior',
  'engineSize',
  'horsepower',
  'doors',
  'seats',
  'driveType',
  'latitude',
  'longitude',
  'dailyPrice',
  'monthlyPrice',
  'depositAmount',
  'minRentalDays',
  'kmLimitPerDay',
  'cancellationPolicy',
  'carTrimId',
] as const

/** What the ad had and the form no longer does: left out, the server would keep the old value. */
function emptiedFields(formData: CarFormData, opened: CarFormData): CarEditPayload {
  const values = toCarValues(formData)
  const before = toCarValues(opened)
  const emptied: CarEditPayload = Object.fromEntries(
    CLEARABLE.filter((key) => before[key] !== undefined && values[key] === undefined).map((key) => [key, null]),
  )
  // An empty list, not null, empties the features.
  return before.features && !values.features ? { ...emptied, features: [] } : emptied
}

/** What the form holds as a whole ad, without its photos. */
function carPayload(formData: CarFormData): CarBackendPayload {
  if (!isSectionDealType('cars', formData.dealType)) {
    throw new Error('dealType is required')
  }
  return { ...toCarValues(formData), dealType: formData.dealType }
}

/** A new ad. `photoUrls` is every photo of it, in order. */
export function buildCarListingPayload(formData: CarFormData, photoUrls: string[]): CarBackendPayload {
  return {
    ...carPayload(formData),
    ...(formData.operationId ? { operationId: formData.operationId } : {}),
    images: photoUrls.length > 0 ? photoUrls : undefined,
  }
}

/**
 * A change to the ad `opened`. The vehicle and the photos are sent only when they changed, and
 * a field that was emptied is sent as such.
 */
export function buildCarEditPayload(formData: CarFormData, photoUrls: string[], opened: CarFormData): CarEditPayload {
  const { brandId, carModelId, carTrimId, ...values } = carPayload(formData)
  const sendsVehicle = (['brandId', 'carModelId', 'carTrimId'] as const).some((key) => formData[key] !== opened[key])
  // A new cover or order is a change too.
  const before = opened.images.map((photo) => photo.uri)
  const changedPhotos = photoUrls.length !== before.length || photoUrls.some((url, i) => url !== before[i])
  const emptied = emptiedFields(formData, opened)
  return {
    ...values,
    ...(sendsVehicle ? { brandId, carModelId, carTrimId } : {}),
    ...emptied,
    version: formData.version || 1,
    ...(changedPhotos ? { images: photoUrls } : {}),
  }
}
