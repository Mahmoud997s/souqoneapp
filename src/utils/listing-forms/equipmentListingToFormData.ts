import { isSectionDealType } from '../../constants/options/dealType'
import { KNOWN_EQUIPMENT_MAKE_KEYS } from '../../constants/equipmentMakes'
import { EMPTY_EQUIPMENT_FORM } from '../../store/equipmentWizardStore'
import { amount, coordinate, typed } from './fromServer'
import type { EquipmentDetailApi } from '../../types/equipmentDetailApi.types'
import type { EquipmentFormData } from '../../types/equipmentForm.types'

/** A published equipment ad as the form holds it, for editing. */
export function equipmentListingToFormData(raw: EquipmentDetailApi): EquipmentFormData {
  const make = raw.make || ''
  return {
    ...EMPTY_EQUIPMENT_FORM,
    dealType: isSectionDealType('equipment', raw.dealType) ? raw.dealType : '',
    isDealTypeLocked: raw.status === 'RENTED',
    equipmentType: raw.equipmentType || '',
    title: raw.title || '',
    description: raw.description || '',
    make,
    isOtherMake: make !== '' && !KNOWN_EQUIPMENT_MAKE_KEYS.has(make),
    model: raw.model || '',
    year: amount(raw.year),
    hoursUsed: typed(raw.hoursUsed),
    condition: raw.condition || '',
    capacity: raw.capacity || '',
    power: raw.power || '',
    weight: raw.weight || '',
    features: raw.features || [],
    price: amount(raw.price),
    isPriceNegotiable: Boolean(raw.isPriceNegotiable),
    dailyPrice: amount(raw.dailyPrice),
    monthlyPrice: amount(raw.monthlyPrice),
    withOperator: Boolean(raw.withOperator),
    deliveryAvailable: Boolean(raw.deliveryAvailable),
    budgetMin: amount(raw.budgetMin),
    budgetMax: amount(raw.budgetMax),
    quantity: amount(raw.quantity) || '1',
    rentalDuration: raw.rentalDuration || '',
    siteDetails: raw.siteDetails || '',
    governorateId: raw.governorateId ?? raw.governorateRef?.id ?? null,
    wilayaId: raw.wilayaId ?? raw.wilayaRef?.id ?? null,
    governorateName: raw.governorateRef?.nameAr || raw.governorate || '',
    wilayaName: raw.wilayaRef?.nameAr || raw.city || '',
    latitude: coordinate(raw.latitude),
    longitude: coordinate(raw.longitude),
    images: (raw.images || []).filter((image) => Boolean(image.url)).map((image) => ({ uri: image.url })),
    whatsappEnabled: raw.whatsappEnabled === true,
    version: raw.version,
  }
}
