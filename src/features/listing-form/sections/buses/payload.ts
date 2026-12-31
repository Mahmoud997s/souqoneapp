import type { BusFormData } from '../../../../types/busForm.types'
import { editedAdPayload, newAdPayload } from '../../../../utils/listingEditPayload'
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
export const buildBusPayload = (form: BusFormData, photoUrls: string[]) =>
  newAdPayload(toBusValues(form), form, photoUrls)

export const buildBusEditPayload = (form: BusFormData, photoUrls: string[], opened: BusFormData) =>
  editedAdPayload({ form, opened, photoUrls, toValues: toBusValues, clearable: CLEARABLE })
