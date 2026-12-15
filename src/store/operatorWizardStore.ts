import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { validateOperatorStep } from '../hooks/useOperatorValidation'
import { normalizeOperatorEquipmentTypes } from '../constants/operators'
import { sanitizeOperatorDraftForm } from '../constants/options/sanitizeDraft'

export interface OperatorWizardFormData {
  operatorType: string
  title: string
  description: string
  experienceYears: string
  equipmentTypes: string[]
  specializations: string[]
  certifications: string[]
  dailyRate: string
  hourlyRate: string
  currency: string
  isPriceNegotiable: boolean
  governorateId?: number | null
  wilayaId?: number | null
  governorateName?: string
  wilayaName?: string
  whatsappEnabled: boolean
  profileImageUrl?: string | null
  isEditMode?: boolean
  editListingId?: string | null
}

interface OperatorWizardState {
  currentStep: number
  formData: OperatorWizardFormData
  errors: Record<string, string>

  setStep: (step: number) => void
  nextStep: () => void
  prevStep: () => void
  setFormField: <K extends keyof OperatorWizardFormData>(key: K, value: OperatorWizardFormData[K]) => void
  setFormData: (data: Partial<OperatorWizardFormData>) => void
  setFieldError: (field: string, error: string) => void
  clearFieldError: (field: string) => void
  setErrors: (errors: Record<string, string>) => void
  clearErrors: () => void
  validateStep: (step: number) => boolean
  resetDraft: () => void
}

export const DEFAULT_OPERATOR_WIZARD_DATA: OperatorWizardFormData = {
  operatorType: 'OPERATOR',
  title: '',
  description: '',
  experienceYears: '',
  equipmentTypes: [],
  specializations: [],
  certifications: [],
  dailyRate: '',
  hourlyRate: '',
  currency: 'OMR',
  isPriceNegotiable: true,
  governorateId: null,
  wilayaId: null,
  governorateName: '',
  wilayaName: '',
  whatsappEnabled: false,
  profileImageUrl: '',
}

export const useOperatorWizardStore = create<OperatorWizardState>()(
  persist(
    (set, get) => ({
      currentStep: 1,
      formData: DEFAULT_OPERATOR_WIZARD_DATA,
      errors: {},

      setStep: (step) => set({ currentStep: step }),
      nextStep: () => set((state) => ({ currentStep: Math.min(state.currentStep + 1, 3) })),
      prevStep: () => set((state) => ({ currentStep: Math.max(state.currentStep - 1, 1) })),

      setFormField: (key, value) => {
        set((state) => {
          const updatedErrors = { ...state.errors }
          delete updatedErrors[key as string]
          if (
            (key === 'dailyRate' || key === 'hourlyRate') &&
            (updatedErrors.dailyRate?.includes('على الأقل') || updatedErrors.hourlyRate?.includes('على الأقل'))
          ) {
            delete updatedErrors.dailyRate
            delete updatedErrors.hourlyRate
          }
          const nextFormData: OperatorWizardFormData = {
            ...state.formData,
            [key]: value,
          }
          if (key === 'equipmentTypes') {
            nextFormData.equipmentTypes = normalizeOperatorEquipmentTypes(value)
          }
          return {
            formData: nextFormData,
            errors: updatedErrors,
          }
        })
      },

      setFormData: (data) => {
        set((state) => {
          const nextFormData: OperatorWizardFormData = {
            ...state.formData,
            ...data,
          }
          if (data.equipmentTypes !== undefined) {
            nextFormData.equipmentTypes = normalizeOperatorEquipmentTypes(data.equipmentTypes)
          }
          return {
            formData: nextFormData,
          }
        })
      },

      setFieldError: (field, error) => {
        set((state) => ({
          errors: { ...state.errors, [field]: error },
        }))
      },

      clearFieldError: (field) => {
        set((state) => {
          const updated = { ...state.errors }
          delete updated[field]
          return { errors: updated }
        })
      },

      setErrors: (errors) => set({ errors }),
      clearErrors: () => set({ errors: {} }),

      validateStep: (step: number) => {
        const { formData } = get()
        const { isValid, errors: newErrors } = validateOperatorStep(step, formData)
        set({ errors: newErrors })
        return isValid
      },

      resetDraft: () =>
        set({
          currentStep: 1,
          formData: DEFAULT_OPERATOR_WIZARD_DATA,
          errors: {},
        }),
    }),
    {
      name: 'souqone_operator_wizard_draft',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentStep: state.currentStep,
        formData: state.formData,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<OperatorWizardState>
        const mergedFormData: OperatorWizardFormData = {
          ...currentState.formData,
          ...(persisted.formData ?? {}),
        }
        mergedFormData.equipmentTypes = normalizeOperatorEquipmentTypes(mergedFormData.equipmentTypes)
        const sanitizedFormData = sanitizeOperatorDraftForm(
          mergedFormData as unknown as Record<string, unknown>,
        ) as unknown as OperatorWizardFormData
        return {
          ...currentState,
          ...persisted,
          formData: sanitizedFormData,
        }
      },
    }
  )
)
