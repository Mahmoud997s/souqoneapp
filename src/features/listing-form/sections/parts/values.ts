import type { PartFormData } from '../../../../types/partForm.types'
import { optionalNumber, optionalText } from '../../../../utils/formValues'
import type { FormValues } from '../../form/types'

export const partValues = (values: FormValues) => values as Partial<PartFormData>
export const isWanted = (values: FormValues) => partValues(values).dealType === 'WANTED'
export const fitsCars = (values: FormValues) => Boolean(partValues(values).compatibleVehicleTypes?.includes('CAR'))

const detailValues = (form: Partial<PartFormData>) => ({
  partNumber: optionalText(form.partNumber),
  quantity: form.quantity || undefined,
  hasWarranty: Boolean(form.hasWarranty),
  // A length typed before the warranty was switched off says nothing.
  warrantyDuration: form.hasWarranty ? form.warrantyDuration || undefined : undefined,
})

// The lists are always sent: an empty one is how the server is told to empty it.
const fitValues = (form: Partial<PartFormData>) => ({
  compatibleVehicleTypes: form.compatibleVehicleTypes ?? [],
  compatibleMakes: form.compatibleMakes ?? [],
  compatibleModels: form.compatibleModels ?? [],
  yearFrom: optionalNumber(form.yearFrom),
  yearTo: optionalNumber(form.yearTo),
})

const placeValues = (form: Partial<PartFormData>) => ({
  governorateId: form.governorateId ?? undefined,
  wilayaId: form.wilayaId ?? undefined,
  latitude: form.latitude ?? undefined,
  longitude: form.longitude ?? undefined,
})

/**
 * What the form holds, named and typed as the server receives it. The validator reads this while
 * the form is still being filled, and the publish payload is made from it.
 */
export function toPartValues(form: Partial<PartFormData>) {
  return {
    dealType: form.dealType || undefined,
    partCategory: form.partCategory || undefined,
    condition: form.condition || undefined,
    isOriginal: form.isOriginal ? form.isOriginal === 'true' : undefined,
    title: form.title?.trim() ?? '',
    description: form.description?.trim() ?? '',
    ...detailValues(form),
    ...fitValues(form),
    price: optionalNumber(form.price),
    currency: 'OMR',
    isPriceNegotiable: Boolean(form.isPriceNegotiable),
    ...placeValues(form),
    whatsappEnabled: form.whatsappEnabled === true,
  }
}
