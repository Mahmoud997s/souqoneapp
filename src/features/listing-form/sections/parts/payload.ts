import type { PartFormData } from '../../../../types/partForm.types'
import { editedAdPayload, newAdPayload } from '../../../../utils/listingEditPayload'
import { toPartValues } from './values'

/** The fields the server empties on null; the others keep what they hold when left out. */
const CLEARABLE = ['partNumber', 'quantity', 'warrantyDuration', 'yearFrom', 'yearTo', 'latitude', 'longitude'] as const

/** A new ad. `photoUrls` is every photo of it, in order. */
export const buildPartPayload = (form: PartFormData, photoUrls: string[]) =>
  newAdPayload(toPartValues(form), form, photoUrls)

export const buildPartEditPayload = (form: PartFormData, photoUrls: string[], opened: PartFormData) =>
  editedAdPayload({ form, opened, photoUrls, toValues: toPartValues, clearable: CLEARABLE })
