import type { DealType } from '../constants/options/dealType'
import type { FormPhoto } from '../utils/imageUpload'

export type CarFormField =
  | 'title'
  | 'description'
  | 'dealType'
  | 'condition'
  | 'year'
  | 'price'
  | 'mileage'
  | 'fuelType'
  | 'transmission'
  | 'bodyType'
  | 'exteriorColor'
  | 'interior'
  | 'engineSize'
  | 'horsepower'
  | 'doors'
  | 'seats'
  | 'driveType'
  | 'features'
  | 'currency'
  | 'isPriceNegotiable'
  | 'dailyPrice'
  | 'monthlyPrice'
  | 'withDriver'
  | 'depositAmount'
  | 'minRentalDays'
  | 'kmLimitPerDay'
  | 'cancellationPolicy'
  | 'deliveryAvailable'
  | 'insuranceIncluded'
  | 'whatsappEnabled'
  | 'governorateId'
  | 'wilayaId'
  | 'latitude'
  | 'longitude'
  | 'brandId'
  | 'carModelId'
  | 'carTrimId'
  | 'make'
  | 'model'
  | 'trim'
  | 'governorateName'
  | 'wilayaName'
  | 'images'
  | 'originalImageUrls'
  | 'version'
  | 'originalBrandId'
  | 'originalCarModelId'

export interface CarFormData {
  title: string
  description: string
  dealType: DealType | ''
  condition: string // 'NEW' | 'USED'

  year: string
  price: string
  mileage: string
  fuelType: string
  transmission: string
  bodyType: string
  exteriorColor: string
  interior: string
  engineSize: string
  horsepower: string
  doors: string
  seats: string
  driveType: string
  features: string[]
  currency: string
  isPriceNegotiable: boolean

  // Rental fields
  dailyPrice: string
  monthlyPrice: string
  withDriver: boolean
  depositAmount: string
  minRentalDays: string
  kmLimitPerDay: string
  cancellationPolicy: string
  deliveryAvailable: boolean
  insuranceIncluded: boolean

  // Contact: the number is always the owner's account phone; this only shows the WhatsApp button
  whatsappEnabled: boolean

  // Location
  governorateId: number | null
  wilayaId: number | null
  latitude: number | null
  longitude: number | null

  // Master Data
  brandId: string
  carModelId: string
  carTrimId: string
  make?: string
  model?: string
  trim?: string
  governorateName?: string
  wilayaName?: string

  // Images
  /** In order, the cover first; a photo the ad already had carries its URL. */
  images: FormPhoto[]
  /** The photos the ad had when its edit opened, in order. */
  originalImageUrls?: string[]
  /** Set when the draft is first sent, so sending it again publishes it once. */
  operationId?: string

  editMode?: boolean
  editListingId?: string
  version?: number
  originalBrandId?: string
  originalCarModelId?: string
}

export interface CarStep5Props {
  formData: CarFormData
  onEditStep: (step: number) => void
}
