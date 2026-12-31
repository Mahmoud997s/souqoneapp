import { isSectionDealType } from '../../constants/options/dealType'
import type { Part } from '../../types/listing.types'
import type { PartFormData } from '../../types/partForm.types'
import { amount, coordinate, originalChoice, typed } from './fromServer'

/** The names an ad's place may come under. */
const placeOf = (part: Part) => ({
  governorateId: part.governorateId ?? part.governorateRef?.id ?? null,
  wilayaId: part.wilayaId ?? part.wilayaRef?.id ?? null,
  governorateName: part.governorateRef?.nameAr ?? part.governorate ?? '',
  wilayaName: part.wilayaRef?.nameAr ?? part.city ?? '',
  latitude: coordinate(part.latitude),
  longitude: coordinate(part.longitude),
})

const fitOf = (part: Part) => ({
  compatibleVehicleTypes: part.compatibleVehicleTypes ?? [],
  compatibleMakes: part.compatibleMakes ?? [],
  compatibleModels: part.compatibleModels ?? [],
  yearFrom: typed(part.yearFrom),
  yearTo: typed(part.yearTo),
})

/** A published part as the form edits it. */
export function partListingToFormData(part: Part): PartFormData {
  return {
    dealType: isSectionDealType('parts', part.dealType) ? part.dealType : '',
    partCategory: part.partCategory ?? '',
    // Older ads hold a condition the form no longer offers.
    condition: part.condition === 'LIKE_NEW' ? 'NEW' : (part.condition ?? ''),
    isOriginal: originalChoice(part.isOriginal),
    title: part.title ?? '',
    description: part.description ?? '',
    partNumber: part.partNumber ?? '',
    quantity: part.quantity ?? '',
    hasWarranty: Boolean(part.hasWarranty),
    warrantyDuration: part.warrantyDuration ?? '',
    ...fitOf(part),
    price: amount(part.price),
    isPriceNegotiable: Boolean(part.isPriceNegotiable),
    ...placeOf(part),
    images: (part.images ?? []).filter((image) => Boolean(image.url)).map((image) => ({ uri: image.url })),
    whatsappEnabled: Boolean(part.whatsappEnabled),
    version: part.version,
  }
}
