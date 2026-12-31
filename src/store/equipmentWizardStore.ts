import { hasMeaningfulEquipmentData } from '../components/ui/DraftResumePrompt'
import { sanitizeEquipmentDraftForm } from '../constants/options/sanitizeDraft'
import { KNOWN_EQUIPMENT_MAKE_KEYS } from '../constants/equipmentMakes'
import type { EquipmentFormData } from '../types/equipmentForm.types'
import { createListingDraftStore } from './listingDraftStore'

export const EMPTY_EQUIPMENT_FORM: EquipmentFormData = {
  dealType: 'SALE',
  equipmentType: '',
  title: '',
  description: '',
  make: '',
  isOtherMake: false,
  model: '',
  year: '',
  hoursUsed: '',
  condition: '',
  capacity: '',
  power: '',
  weight: '',
  features: [],
  price: '',
  isPriceNegotiable: false,
  dailyPrice: '',
  monthlyPrice: '',
  withOperator: false,
  deliveryAvailable: false,
  budgetMin: '',
  budgetMax: '',
  quantity: '1',
  rentalDuration: '',
  siteDetails: '',
  governorateId: null,
  wilayaId: null,
  governorateName: '',
  wilayaName: '',
  latitude: null,
  longitude: null,
  images: [],
  whatsappEnabled: false,
}

interface OldDraft {
  formData?: Record<string, unknown>
  currentStep?: number
}

/** Earlier builds saved the maker and the place under other names. */
export function readOldEquipmentDraft(saved: object): object {
  const { formData: old, currentStep } = saved as OldDraft
  if (!old) return saved
  // An edit saved in the draft's place is a published ad, not a draft.
  if (old.editMode) return {}
  if (!('governorate' in old)) return saved
  const { governorate, city, existingImages, removedImageIds, editMode, editListingId, ...rest } = old
  const make = String(rest.make ?? '')
  const formData = {
    ...rest,
    isOtherMake: make !== '' && !KNOWN_EQUIPMENT_MAKE_KEYS.has(make),
    governorateName: governorate ?? '',
    wilayaName: city ?? '',
  }
  const step = currentStep ?? 1
  const isDraft = hasMeaningfulEquipmentData({
    currentStep: step,
    formData: { ...EMPTY_EQUIPMENT_FORM, ...formData },
  })
  return { formData, currentStep: step, isDraft }
}

export const useEquipmentWizardStore = createListingDraftStore<EquipmentFormData>({
  // The name earlier builds saved under, so their drafts are still there.
  name: 'souqone_equipment_wizard_draft',
  empty: EMPTY_EQUIPMENT_FORM,
  steps: 5,
  sanitize: sanitizeEquipmentDraftForm,
  readSaved: readOldEquipmentDraft,
})
