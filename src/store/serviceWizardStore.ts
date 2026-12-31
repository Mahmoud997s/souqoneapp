import { hasMeaningfulServiceData } from '../components/ui/DraftResumePrompt'
import { sanitizeServiceDraftForm } from '../constants/options/sanitizeDraft'
import type { ServiceFormData } from '../types/serviceForm.types'
import { typed } from '../utils/listing-forms/fromServer'
import { coverFirst, createListingDraftStore, EMPTY_LISTING_PLACE, readDraft, type FlaggedPhoto } from './listingDraftStore'

export const EMPTY_SERVICE_FORM: ServiceFormData = {
  serviceType: '',
  providerType: '',
  providerName: '',
  images: [],
  title: '',
  description: '',
  specializations: [],
  isHomeService: false,
  workingDays: [],
  workingHoursOpen: '',
  workingHoursClose: '',
  priceFrom: '',
  priceTo: '',
  address: '',
  website: '',
  ...EMPTY_LISTING_PLACE,
}

interface OldDraft {
  formData?: Record<string, unknown>
  currentStep?: number
}

/** Earlier builds saved numbers as numbers, the place under other names and the cover as a flag. */
export function readOldServiceDraft(saved: object): object {
  const { formData: old, currentStep } = saved as OldDraft
  if (!old || !('governorateNameAr' in old)) return saved
  const { governorateNameAr, wilayaNameAr, images, existingImages, removedImageIds, currency, ...rest } = old
  const formData = {
    ...rest,
    serviceType: rest.serviceType ?? '',
    providerType: rest.providerType ?? '',
    workingHoursOpen: rest.workingHoursOpen ?? '',
    workingHoursClose: rest.workingHoursClose ?? '',
    priceFrom: typed(rest.priceFrom as number | null),
    priceTo: typed(rest.priceTo as number | null),
    governorateName: governorateNameAr ?? '',
    wilayaName: wilayaNameAr ?? '',
    images: coverFirst((images ?? []) as FlaggedPhoto[]),
  }
  return readDraft(formData, currentStep, EMPTY_SERVICE_FORM, hasMeaningfulServiceData)
}

export const useServiceWizardStore = createListingDraftStore<ServiceFormData>({
  // The name earlier builds saved under, so their drafts are still there.
  name: 'service-wizard-draft',
  empty: EMPTY_SERVICE_FORM,
  steps: 6,
  sanitize: sanitizeServiceDraftForm,
  readSaved: readOldServiceDraft,
})
