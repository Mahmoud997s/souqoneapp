import { optionalNumber, optionalText } from '../../../../utils/formValues'
import type { EquipmentFormData } from '../../../../types/equipmentForm.types'
import type { FormValues } from '../../form/types'

export const equipmentValues = (values: FormValues) => values as Partial<EquipmentFormData>
export const isSale = (values: FormValues) => equipmentValues(values).dealType === 'SALE'
export const isRental = (values: FormValues) => equipmentValues(values).dealType === 'RENTAL'
export const isWanted = (values: FormValues) => equipmentValues(values).dealType === 'WANTED'


function dealValues(form: Partial<EquipmentFormData>) {
  if (isSale(form)) return { price: optionalNumber(form.price), isPriceNegotiable: Boolean(form.isPriceNegotiable) }
  if (isRental(form)) return { dailyPrice: optionalNumber(form.dailyPrice), monthlyPrice: optionalNumber(form.monthlyPrice) }
  if (!isWanted(form)) return {}
  return {
    budgetMin: optionalNumber(form.budgetMin),
    budgetMax: optionalNumber(form.budgetMax),
    quantity: optionalNumber(form.quantity),
    rentalDuration: form.rentalDuration || undefined,
  }
}

function specValues(form: Partial<EquipmentFormData>) {
  return {
    make: optionalText(form.make),
    model: optionalText(form.model),
    year: optionalNumber(form.year),
    hoursUsed: optionalNumber(form.hoursUsed),
    condition: form.condition || undefined,
    capacity: optionalText(form.capacity),
    power: optionalText(form.power),
    weight: optionalText(form.weight),
    features: form.features?.length ? form.features : undefined,
  }
}

/**
 * What the form holds, named and typed as the server receives it. The validator reads this while
 * the form is still being filled, and the publish payload is made from it.
 */
export function toEquipmentValues(form: Partial<EquipmentFormData>) {
  return {
    title: form.title?.trim() ?? '',
    description: form.description?.trim() ?? '',
    dealType: form.dealType || undefined,
    equipmentType: form.equipmentType || undefined,
    ...specValues(form),
    currency: 'OMR',
    ...dealValues(form),
    // Only a rental offers these, so another deal says no rather than keeping a yes.
    withOperator: isRental(form) && Boolean(form.withOperator),
    deliveryAvailable: isRental(form) && Boolean(form.deliveryAvailable),
    siteDetails: optionalText(form.siteDetails),
    governorateId: form.governorateId ?? undefined,
    wilayaId: form.wilayaId ?? undefined,
    latitude: form.latitude ?? undefined,
    longitude: form.longitude ?? undefined,
    whatsappEnabled: form.whatsappEnabled === true,
  }
}
