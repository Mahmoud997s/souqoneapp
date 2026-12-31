import { CarFormData } from '../types/carForm.types'
import { sanitizeCarDraftForm } from '../constants/options/sanitizeDraft'
import { createListingDraftStore } from './listingDraftStore'

export const EMPTY_CAR_FORM: CarFormData = {
  title: '',
  description: '',
  dealType: '',
  condition: '',

  year: '',
  price: '',
  mileage: '',
  fuelType: '',
  transmission: '',
  bodyType: '',
  exteriorColor: '',
  interior: '',
  engineSize: '',
  horsepower: '',
  doors: '',
  seats: '',
  driveType: '',
  features: [],
  currency: 'OMR',
  isPriceNegotiable: false,

  // Rental fields
  dailyPrice: '',
  monthlyPrice: '',
  withDriver: false,
  depositAmount: '',
  minRentalDays: '',
  kmLimitPerDay: '',
  cancellationPolicy: '',
  deliveryAvailable: false,
  insuranceIncluded: false,

  // Contact
  whatsappEnabled: false,

  // Location
  governorateId: null,
  wilayaId: null,
  latitude: null,
  longitude: null,

  // Master Data
  brandId: '',
  carModelId: '',
  carTrimId: '',

  images: [],
}

export const useCarWizardStore = createListingDraftStore<CarFormData>({
  name: 'car-wizard-storage',
  empty: EMPTY_CAR_FORM,
  steps: 5,
  sanitize: sanitizeCarDraftForm,
})
