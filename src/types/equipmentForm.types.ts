import type { DealType } from '../constants/options/dealType'
import type { ListingPlace } from '../store/listingDraftStore'
import type { FormPhoto } from '../utils/imageUpload'
import type { EquipmentType } from './equipment.types'

/** The equipment form, the new ad's and an edit's. Typed values are kept as the person wrote them. */
export interface EquipmentFormData extends ListingPlace {
  dealType: DealType | ''
  /** The server keeps the deal type of rented equipment, so the form does too. */
  isDealTypeLocked?: boolean
  equipmentType: EquipmentType | ''
  title: string
  description: string
  /** A listed maker's key, or the name typed. */
  make: string
  /** The maker is not on the list, so its name is typed. */
  isOtherMake: boolean
  model: string
  year: string
  hoursUsed: string
  condition: string
  capacity: string
  power: string
  weight: string
  features: string[]
  price: string
  isPriceNegotiable: boolean
  dailyPrice: string
  monthlyPrice: string
  withOperator: boolean
  deliveryAvailable: boolean
  budgetMin: string
  budgetMax: string
  quantity: string
  rentalDuration: string
  siteDetails: string
  images: FormPhoto[]
  version?: number
  operationId?: string
}
