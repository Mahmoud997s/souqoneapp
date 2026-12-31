import type { ListingForm } from '../store/listingDraftStore'
import type { FormPhoto } from '../utils/imageUpload'

/** A picture of the card: the owner's own, marked, or a licence's. */
export type OperatorPhoto = FormPhoto & { isPortrait?: boolean }

/** An operator's card as its form holds it. */
export interface OperatorFormData extends ListingForm {
  images: OperatorPhoto[]
  operatorType: string
  title: string
  description: string
  experienceYears: string
  equipmentTypes: string[]
  specializations: string[]
  /** The licences written as words; the pictured ones are in `images`. */
  certifications: string[]
  dailyRate: string
  hourlyRate: string
  isPriceNegotiable: boolean
  governorateId: number | null
  wilayaId: number | null
  governorateName: string
  wilayaName: string
  latitude: number | null
  longitude: number | null
  whatsappEnabled: boolean
}
