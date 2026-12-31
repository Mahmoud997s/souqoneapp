import type { BusFormData } from '../../../../types/busForm.types'
import { changedPhotos, emptiedFields } from '../../../../utils/listingEditPayload'
import { toBusValues } from './values'

/** The fields the server empties on null; the others keep what they hold when left out. */
const CLEARABLE = [
  'manufacturerId',
  'modelId',
  'mileage',
  'fuelType',
  'transmission',
  'plateNumber',
  'price',
  'dailyPrice',
  'monthlyPrice',
  'contractType',
  'contractClient',
  'contractMonthly',
  'contractDuration',
  'contractExpiry',
  'latitude',
  'longitude',
] as const

/** A new ad. `photoUrls` is every photo of it, in order. */
export function buildBusPayload(form: BusFormData, photoUrls: string[]) {
  return {
    ...toBusValues(form),
    ...(form.operationId ? { operationId: form.operationId } : {}),
    images: photoUrls,
  }
}

/** A change to the ad `opened`: an emptied field is sent as such, the photos only when changed. */
export function buildBusEditPayload(form: BusFormData, photoUrls: string[], opened: BusFormData) {
  const values = toBusValues(form)
  // The server keeps a rented bus's deal type, and refuses a request that names another.
  const { dealType, ...rest } = values
  return {
    ...rest,
    ...(form.isDealTypeLocked ? {} : { dealType }),
    ...emptiedFields(values, toBusValues(opened), CLEARABLE),
    version: form.version || 1,
    ...changedPhotos(photoUrls, opened.images),
  }
}
