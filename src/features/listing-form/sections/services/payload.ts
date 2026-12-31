import type { ServiceFormData } from '../../../../types/serviceForm.types'
import { editedAdPayload, newAdPayload } from '../../../../utils/listingEditPayload'
import { toServiceValues } from './values'

/** The fields the server empties on null; the others keep what they hold when left out. */
const CLEARABLE = ['priceTo', 'workingHoursOpen', 'workingHoursClose', 'address', 'website', 'latitude', 'longitude'] as const

/** A new ad. `photoUrls` is every photo of it, in order. */
export const buildServicePayload = (form: ServiceFormData, photoUrls: string[]) =>
  newAdPayload(toServiceValues(form), form, photoUrls)

export const buildServiceEditPayload = (form: ServiceFormData, photoUrls: string[], opened: ServiceFormData) =>
  editedAdPayload({ form, opened, photoUrls, toValues: toServiceValues, clearable: CLEARABLE })
