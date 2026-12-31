import type { OperatorFormData } from '../../../../types/operatorForm.types'
import { emptiedFields, repeatKey } from '../../../../utils/listingEditPayload'
import { toOperatorValues } from './values'

/** The fields the server empties on null. */
const CLEARABLE = ['profileImageUrl', 'dailyRate', 'hourlyRate', 'latitude', 'longitude'] as const

/** `urls` are the addresses of `form.images`, in their order. */
const withAddresses = (form: OperatorFormData, urls: string[]): OperatorFormData => ({
  ...form,
  images: form.images.map((photo, index) => ({ ...photo, uploadedUrl: urls[index] })),
})

export const buildOperatorPayload = (form: OperatorFormData, urls: string[]) => ({
  ...toOperatorValues(withAddresses(form, urls)),
  ...repeatKey(form),
})

export function buildOperatorEditPayload(form: OperatorFormData, urls: string[], opened: OperatorFormData) {
  const values = toOperatorValues(withAddresses(form, urls))
  return {
    ...values,
    ...emptiedFields(values, toOperatorValues(opened), CLEARABLE),
    version: form.version || 1,
  }
}
