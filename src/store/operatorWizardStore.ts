import { hasMeaningfulOperatorData } from '../components/ui/DraftResumePrompt'
import { normalizeOperatorEquipmentTypes } from '../constants/operators'
import { sanitizeOperatorDraftForm } from '../constants/options/sanitizeDraft'
import type { OperatorFormData } from '../types/operatorForm.types'
import { operatorFiles } from '../utils/listing-forms/operatorFiles'
import { createListingDraftStore } from './listingDraftStore'

export const EMPTY_OPERATOR_FORM: OperatorFormData = {
  operatorType: '',
  title: '',
  description: '',
  experienceYears: '',
  equipmentTypes: [],
  specializations: [],
  certifications: [],
  images: [],
  dailyRate: '',
  hourlyRate: '',
  isPriceNegotiable: true,
  governorateId: null,
  wilayaId: null,
  governorateName: '',
  wilayaName: '',
  latitude: null,
  longitude: null,
  whatsappEnabled: false,
}

interface OldDraft {
  formData?: Record<string, unknown>
  currentStep?: number
}

/** Earlier builds saved the card's picture and its licences as addresses. */
export function readOldOperatorDraft(saved: object): object {
  const { formData: old, currentStep } = saved as OldDraft
  if (!old || Array.isArray(old.images)) return saved
  const { profileImageUrl, certifications, currency, isEditMode, editListingId, ...rest } = old
  const formData = {
    ...rest,
    ...operatorFiles(profileImageUrl as string | undefined, (certifications as string[] | undefined) ?? []),
  }
  const step = currentStep ?? 1
  const isDraft = hasMeaningfulOperatorData({ currentStep: step, formData: { ...EMPTY_OPERATOR_FORM, ...formData } })
  return { formData, currentStep: step, isDraft }
}

export const useOperatorWizardStore = createListingDraftStore<OperatorFormData>({
  // The name earlier builds saved under, so their drafts are still there.
  name: 'souqone_operator_wizard_draft',
  empty: EMPTY_OPERATOR_FORM,
  steps: 4,
  sanitize: (form) =>
    sanitizeOperatorDraftForm({ ...form, equipmentTypes: normalizeOperatorEquipmentTypes(form.equipmentTypes) }),
  readSaved: readOldOperatorDraft,
})
