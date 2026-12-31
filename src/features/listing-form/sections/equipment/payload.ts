import type { EquipmentFormData } from '../../../../types/equipmentForm.types'
import { editedAdPayload, newAdPayload } from '../../../../utils/listingEditPayload'
import { toEquipmentValues } from './values'

/** The fields the server empties on null; the others keep what they hold when left out. */
const CLEARABLE = [
  'make',
  'model',
  'year',
  'hoursUsed',
  'capacity',
  'power',
  'weight',
  'price',
  'dailyPrice',
  'monthlyPrice',
  'budgetMin',
  'budgetMax',
  'rentalDuration',
  'siteDetails',
  'latitude',
  'longitude',
] as const

/** A new ad. `photoUrls` is every photo of it, in order. */
export const buildEquipmentPayload = (form: EquipmentFormData, photoUrls: string[]) =>
  newAdPayload(toEquipmentValues(form), form, photoUrls)

export const buildEquipmentEditPayload = (form: EquipmentFormData, photoUrls: string[], opened: EquipmentFormData) =>
  editedAdPayload({ form, opened, photoUrls, toValues: toEquipmentValues, clearable: CLEARABLE })
