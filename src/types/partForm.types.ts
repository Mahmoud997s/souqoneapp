import type { ListingForm } from '../store/listingDraftStore'

export type PartDealType = 'SALE' | 'WANTED'

export type PartCategoryValue =
  | 'ENGINE' | 'BODY' | 'ELECTRICAL' | 'SUSPENSION' | 'BRAKES'
  | 'INTERIOR' | 'TIRES' | 'BATTERIES' | 'OILS' | 'ACCESSORIES' | 'OTHER'

export type PartConditionValue = 'NEW' | 'USED' | 'REFURBISHED'

export type WarrantyDurationValue = 'ONE_MONTH' | 'THREE_MONTHS' | 'SIX_MONTHS' | 'ONE_YEAR' | 'TWO_YEARS'

export type QuantityRangeValue =
  | 'ONE' | 'TWO_TO_FIVE' | 'SIX_TO_TEN' | 'ELEVEN_TO_TWENTY'
  | 'TWENTY_TO_FIFTY' | 'FIFTY_TO_HUNDRED' | 'OVER_HUNDRED'

export type CompatibleVehicleType = 'CAR' | 'BUS' | 'EQUIPMENT'

export interface PartFormData extends ListingForm {
  dealType: PartDealType | ''
  partCategory: PartCategoryValue | ''
  condition: PartConditionValue | ''
  /** Original or aftermarket, as the two choices of the form; empty until one is chosen. */
  isOriginal: 'true' | 'false' | ''

  title: string
  description: string
  partNumber: string
  quantity: QuantityRangeValue | ''
  hasWarranty: boolean
  warrantyDuration: WarrantyDurationValue | ''

  compatibleVehicleTypes: CompatibleVehicleType[]
  /** Brand names as the server holds them, or `all`. */
  compatibleMakes: string[]
  compatibleModels: string[]
  yearFrom: string
  yearTo: string

  price: string
  isPriceNegotiable: boolean
  governorateId: number | null
  wilayaId: number | null
  governorateName: string
  wilayaName: string
  latitude: number | null
  longitude: number | null
  whatsappEnabled: boolean
}
