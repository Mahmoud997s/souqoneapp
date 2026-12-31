import { hasMeaningfulBusData } from '../components/ui/DraftResumePrompt'
import { sanitizeBusDraftForm } from '../constants/options/sanitizeDraft'
import { CUSTOM_CATALOG_ID, type BusFormData } from '../types/busForm.types'
import { createListingDraftStore, EMPTY_LISTING_PLACE, readDraft } from './listingDraftStore'

export const EMPTY_BUS_FORM: BusFormData = {
  dealType: '',
  hasContract: false,
  busType: '',
  title: '',
  description: '',
  manufacturerId: '',
  modelId: '',
  make: '',
  model: '',
  year: '',
  capacity: '',
  mileage: '',
  condition: '',
  transmission: '',
  fuelType: '',
  features: [],
  plateNumber: '',
  price: '',
  isPriceNegotiable: false,
  dailyPrice: '',
  monthlyPrice: '',
  withDriver: false,
  contractType: '',
  contractClient: '',
  contractMonthly: '',
  contractDuration: '',
  contractExpiry: '',
  ...EMPTY_LISTING_PLACE,
  images: [],
}

interface OldDraft {
  data?: Record<string, unknown>
  currentStep?: number
  editMode?: boolean
}

/** Earlier builds saved the draft under `data`, with other names for some fields. */
export function readOldBusDraft(saved: object): object {
  const { data, currentStep, editMode } = saved as OldDraft
  // An edit saved in the draft's place is a published ad, not a draft.
  if (editMode) return {}
  if (!data) return saved
  const { governorateNameAr, wilayaNameAr, contractExpiry, images, currency, existingImages, removedImageIds, ...rest } = data
  const formData = {
    ...rest,
    // Earlier builds kept a chosen photo as its address alone.
    images: Array.isArray(images) ? images.map((uri) => ({ uri })) : [],
    governorateName: governorateNameAr ?? '',
    wilayaName: wilayaNameAr ?? '',
    contractExpiry: contractExpiry ?? '',
    manufacturerId: rest.manufacturerId || (rest.make ? CUSTOM_CATALOG_ID : ''),
    modelId: rest.modelId || (rest.model ? CUSTOM_CATALOG_ID : ''),
  }
  return readDraft(formData, currentStep, EMPTY_BUS_FORM, hasMeaningfulBusData)
}

export const useBusWizardStore = createListingDraftStore<BusFormData>({
  name: 'bus-wizard-storage',
  empty: EMPTY_BUS_FORM,
  steps: 6,
  sanitize: sanitizeBusDraftForm,
  readSaved: readOldBusDraft,
})
