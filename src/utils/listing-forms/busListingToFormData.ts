import type { BusDetailApi } from '../../types/busDetailApi.types'
import { CUSTOM_CATALOG_ID, type BusFormData } from '../../types/busForm.types'
import { EMPTY_BUS_FORM } from '../../store/busWizardStore'

const typed = (value: number | string | null | undefined) => (value === null || value === undefined ? '' : String(value))
/** An amount of zero is the server's "none". */
const amount = (value: number | string | null | undefined) => (value ? String(value) : '')
const coordinate = (value: number | string | null | undefined) => (value != null ? Number(value) : null)

/** A name the catalog has no id for was typed. */
const chosen = (id: string | null | undefined, name: string | undefined) => id || (name ? CUSTOM_CATALOG_ID : '')

/** A published bus as the form holds it, for editing. */
export function busListingToFormData(raw: BusDetailApi): BusFormData {
  return {
    ...EMPTY_BUS_FORM,
    dealType: raw.dealType || '',
    isDealTypeLocked: raw.status === 'RENTED',
    hasContract: raw.dealType === 'SALE' && Boolean(raw.hasContract),
    busType: raw.busType || '',
    title: raw.title || '',
    description: raw.description || '',
    manufacturerId: chosen(raw.manufacturerId, raw.make),
    modelId: chosen(raw.modelId, raw.model),
    make: raw.make || '',
    model: raw.model || '',
    year: amount(raw.year),
    capacity: amount(raw.capacity),
    mileage: typed(raw.mileage),
    condition: raw.condition || '',
    transmission: raw.transmission || '',
    fuelType: raw.fuelType || '',
    features: raw.features || [],
    plateNumber: raw.plateNumber || '',
    price: amount(raw.price),
    isPriceNegotiable: Boolean(raw.isPriceNegotiable),
    dailyPrice: amount(raw.dailyPrice),
    monthlyPrice: amount(raw.monthlyPrice),
    withDriver: Boolean(raw.withDriver),
    contractType: raw.contractType || '',
    contractClient: raw.contractClient || '',
    contractMonthly: amount(raw.contractMonthly),
    contractDuration: amount(raw.contractDuration),
    // Stored as midnight UTC of the chosen day, so the day is the text before the time.
    contractExpiry: raw.contractExpiry ? String(raw.contractExpiry).split('T')[0] : '',
    governorateId: raw.governorateId ? Number(raw.governorateId) : null,
    wilayaId: raw.wilayaId ? Number(raw.wilayaId) : null,
    governorateName: raw.governorateRef?.nameAr ?? raw.governorate?.nameAr ?? raw.governorateNameAr ?? '',
    wilayaName: raw.wilayaRef?.nameAr ?? raw.wilaya?.nameAr ?? raw.wilayaNameAr ?? '',
    latitude: coordinate(raw.latitude),
    longitude: coordinate(raw.longitude),
    images: (raw.images || [])
      .map((image: { url?: string } | string) => (typeof image === 'string' ? image : image.url))
      .filter((url: string | undefined): url is string => Boolean(url))
      .map((uri: string) => ({ uri })),
    whatsappEnabled: raw.whatsappEnabled === true,
    version: raw.version,
  }
}
