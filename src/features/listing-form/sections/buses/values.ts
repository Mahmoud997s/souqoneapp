import { optionalNumber, optionalText } from '../../../../utils/formValues'
import type { DealType } from '../../../../constants/options/dealType'
import { CUSTOM_CATALOG_ID, type BusFormData } from '../../../../types/busForm.types'
import type { BusType } from '../../../../types/bus.types'
import type { FormValues } from '../../form/types'

export const busValues = (values: FormValues) => values as Partial<BusFormData>
export const isSale = (values: FormValues) => busValues(values).dealType === 'SALE'
export const isRental = (values: FormValues) => busValues(values).dealType === 'RENTAL'
export const hasContract = (values: FormValues) => isSale(values) && Boolean(busValues(values).hasContract)
export const needsMileage = (values: FormValues) => busValues(values).condition !== 'NEW'
/** A maker picked from the catalog, whose models it can list. */
export const catalogId = (id: string | undefined) => (id && id !== CUSTOM_CATALOG_ID ? id : undefined)


function contractValues(form: Partial<BusFormData>) {
  if (!hasContract(form)) return {}
  return {
    contractType: form.contractType || undefined,
    contractClient: optionalText(form.contractClient),
    contractMonthly: optionalNumber(form.contractMonthly),
    contractDuration: optionalNumber(form.contractDuration),
    contractExpiry: form.contractExpiry || undefined,
  }
}

function priceValues(form: Partial<BusFormData>) {
  if (isSale(form)) return { price: optionalNumber(form.price), isPriceNegotiable: Boolean(form.isPriceNegotiable) }
  if (!isRental(form)) return {}
  return {
    dailyPrice: optionalNumber(form.dailyPrice),
    monthlyPrice: optionalNumber(form.monthlyPrice),
    withDriver: Boolean(form.withDriver),
  }
}

/**
 * What the form holds, named and typed as the server receives it. The validator reads this while
 * the form is still being filled, and the publish payload is made from it.
 */
export function toBusValues(form: Partial<BusFormData>) {
  return {
    title: form.title?.trim() ?? '',
    description: form.description?.trim() ?? '',
    dealType: form.dealType as DealType | undefined,
    hasContract: hasContract(form),
    busType: (form.busType || undefined) as BusType | undefined,
    make: form.make?.trim() ?? '',
    model: form.model?.trim() ?? '',
    manufacturerId: catalogId(form.manufacturerId),
    modelId: catalogId(form.modelId),
    year: optionalNumber(form.year),
    capacity: optionalNumber(form.capacity),
    // A new bus has driven nothing, whatever was typed before it was marked new.
    mileage: needsMileage(form) ? optionalNumber(form.mileage) : 0,
    condition: form.condition || undefined,
    transmission: form.transmission || undefined,
    fuelType: form.fuelType || undefined,
    features: form.features?.length ? form.features : undefined,
    plateNumber: optionalText(form.plateNumber),
    currency: 'OMR',
    ...priceValues(form),
    ...contractValues(form),
    governorateId: form.governorateId ?? undefined,
    wilayaId: form.wilayaId ?? undefined,
    latitude: form.latitude ?? undefined,
    longitude: form.longitude ?? undefined,
    whatsappEnabled: form.whatsappEnabled === true,
  }
}
