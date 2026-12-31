import { hasMeaningfulPartData } from '../components/ui/DraftResumePrompt'
import { sanitizePartDraftForm } from '../constants/options/sanitizeDraft'
import type { PartFormData } from '../types/partForm.types'
import type { FormPhoto } from '../utils/imageUpload'
import { originalChoice, typed } from '../utils/listing-forms/fromServer'
import { createListingDraftStore, EMPTY_LISTING_PLACE, readDraft } from './listingDraftStore'

export const EMPTY_PART_FORM: PartFormData = {
  dealType: '',
  partCategory: '',
  condition: '',
  isOriginal: '',
  title: '',
  description: '',
  partNumber: '',
  quantity: '',
  hasWarranty: false,
  warrantyDuration: '',
  compatibleVehicleTypes: [],
  compatibleMakes: [],
  compatibleModels: [],
  yearFrom: '',
  yearTo: '',
  price: '',
  isPriceNegotiable: false,
  images: [],
  ...EMPTY_LISTING_PLACE,
}

interface OldDraft {
  formData?: Record<string, unknown>
  currentStep?: number
}

type OldPhoto = FormPhoto & { isPrimary?: boolean }

/** The new form has no cover flag: the first photo is the cover. */
const coverFirst = (photos: readonly OldPhoto[]): FormPhoto[] =>
  [...photos]
    .sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)))
    .map(({ isPrimary: _isPrimary, ...photo }) => photo)

/** Earlier builds saved numbers as numbers, the place under other names and the cover as a flag. */
export function readOldPartDraft(saved: object): object {
  const { formData: old, currentStep } = saved as OldDraft
  if (!old || !('governorateNameAr' in old)) return saved
  const {
    governorateNameAr,
    wilayaNameAr,
    images,
    existingImages,
    removedImageIds,
    imageLedger,
    currency,
    editMode,
    editListingId,
    version,
    ...rest
  } = old
  const formData = {
    ...rest,
    partCategory: rest.partCategory ?? '',
    condition: rest.condition ?? '',
    isOriginal: originalChoice(rest.isOriginal as boolean | null | undefined),
    quantity: rest.quantity ?? '',
    warrantyDuration: rest.warrantyDuration ?? '',
    yearFrom: typed(rest.yearFrom as number | null),
    yearTo: typed(rest.yearTo as number | null),
    price: typed(rest.price as number | null),
    governorateName: governorateNameAr ?? '',
    wilayaName: wilayaNameAr ?? '',
    images: coverFirst((images ?? []) as OldPhoto[]),
  }
  return readDraft(formData, currentStep, EMPTY_PART_FORM, hasMeaningfulPartData)
}

export const usePartWizardStore = createListingDraftStore<PartFormData>({
  // The name and version earlier builds saved under, so their drafts are still there.
  name: 'part-wizard-draft',
  savedVersion: 1,
  empty: EMPTY_PART_FORM,
  steps: 6,
  sanitize: sanitizePartDraftForm,
  readSaved: readOldPartDraft,
})
