import type { ServiceFormData } from '../../../../types/serviceForm.types'
import { optionalNumber, optionalText, placeValues, writtenValues } from '../../../../utils/formValues'
import type { FormValues } from '../../form/types'
import { inWeekOrder, specialisationChoices } from './options'

export const serviceValues = (values: FormValues) => values as Partial<ServiceFormData>

/** The chosen specialisations that belong to the chosen type; the server refuses any other. */
export function specialisationsOf({ serviceType, specializations = [] }: Partial<ServiceFormData>) {
  const offered = new Set(specialisationChoices(serviceType).map((choice) => choice.value))
  return specializations.filter((code) => offered.has(code))
}

const providerValues = (form: Partial<ServiceFormData>) => ({
  serviceType: form.serviceType || undefined,
  providerType: form.providerType || undefined,
  providerName: form.providerName?.trim() ?? '',
})

// The lists are always sent: an empty one is how the server is told to empty it.
const offerValues = (form: Partial<ServiceFormData>) => ({
  specializations: specialisationsOf(form),
  isHomeService: Boolean(form.isHomeService),
  workingDays: inWeekOrder(form.workingDays ?? []),
  workingHoursOpen: form.workingHoursOpen || undefined,
  workingHoursClose: form.workingHoursClose || undefined,
})

const priceValues = (form: Partial<ServiceFormData>) => ({
  priceFrom: optionalNumber(form.priceFrom),
  priceTo: optionalNumber(form.priceTo),
  currency: 'OMR',
})

/**
 * What the form holds, named and typed as the server receives it. The validator reads this while
 * the form is still being filled, and the publish payload is made from it.
 */
export function toServiceValues(form: Partial<ServiceFormData>) {
  return {
    ...providerValues(form),
    ...writtenValues(form),
    ...offerValues(form),
    ...priceValues(form),
    address: optionalText(form.address),
    website: optionalText(form.website),
    ...placeValues(form),
  }
}
