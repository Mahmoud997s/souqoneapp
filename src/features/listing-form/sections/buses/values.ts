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

const text = (value: string | undefined) => value?.trim() || undefined
const number = (value: string | undefined) => (value && !isNaN(Number(value)) ? Number(value) : undefined)

function contractValues(form: Partial<BusFormData>) {
  if (!hasContract(form)) return {}
  return {
    contractType: form.contractType || undefined,
    contractClient: text(form.contractClient),
    contractMonthly: number(form.contractMonthly),
    contractDuration: number(form.contractDuration),
    contractExpiry: form.contractExpiry || undefined,
  }
}

function priceValues(form: Partial<BusFormData>) {
  if (isSale(form)) return { price: number(form.price), isPriceNegotiable: Boolean(form.isPriceNegotiable) }
  if (!isRental(form)) return {}
  return {
    dailyPrice: number(form.dailyPrice),
    monthlyPrice: number(form.monthlyPrice),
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
    year: number(form.year),
    capacity: number(form.capacity),
    // A new bus has driven nothing, whatever was typed before it was marked new.
    mileage: needsMileage(form) ? number(form.mileage) : 0,
    condition: form.condition || undefined,
    transmission: form.transmission || undefined,
    fuelType: form.fuelType || undefined,
    features: form.features?.length ? form.features : undefined,
    plateNumber: text(form.plateNumber),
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
