import type { FormPhoto } from '../utils/imageUpload'

/** The bus form, the new ad's and an edit's. Typed values are kept as the person wrote them. */
export interface BusFormData {
  dealType: string
  /** The server keeps the deal type of a rented bus, so the form does too. */
  isDealTypeLocked?: boolean
  /** A sale of a bus that has an operating contract. */
  hasContract: boolean
  busType: string
  title: string
  description: string
  /** A catalog id, `CUSTOM_CATALOG_ID` when the name is typed, or empty. */
  manufacturerId: string
  modelId: string
  make: string
  model: string
  year: string
  capacity: string
  mileage: string
  condition: string
  transmission: string
  fuelType: string
  features: string[]
  plateNumber: string
  price: string
  isPriceNegotiable: boolean
  dailyPrice: string
  monthlyPrice: string
  withDriver: boolean
  contractType: string
  contractClient: string
  contractMonthly: string
  /** Months left. */
  contractDuration: string
  /** `YYYY-MM-DD`. */
  contractExpiry: string
  governorateId: number | null
  wilayaId: number | null
  governorateName: string
  wilayaName: string
  latitude: number | null
  longitude: number | null
  images: FormPhoto[]
  whatsappEnabled: boolean
  version?: number
  operationId?: string
}

/** Stands for a maker or model the catalog does not have. */
export const CUSTOM_CATALOG_ID = 'custom'
