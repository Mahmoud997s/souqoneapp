import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import * as Crypto from 'expo-crypto'
import { withUploadedUrl, withoutUploadedUrls } from '../utils/imageUpload'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { CarFormData, CarFormField } from '../types/carForm.types'
import { sanitizeCarDraftForm } from '../constants/options/sanitizeDraft'

interface CarWizardState {
  currentStep: number
  formData: CarFormData
  isDraft: boolean
  /** When the draft last changed. */
  savedAt: number | null

  // Actions
  setStep: (step: number) => void
  nextStep: () => void
  prevStep: () => void
  updateField: <K extends keyof CarFormData>(field: K, value: CarFormData[K]) => void
  updateFields: (patch: Partial<CarFormData>) => void
  resetForm: () => void
  /** The id this draft is saved under: the server answers a repeat with the listing it already made. */
  draftOperationId: () => string
  keepUploadedUrl: (uri: string, url: string) => void
  forgetUploadedUrls: () => void
}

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

export const useCarWizardStore = create<CarWizardState>()(
  persist(
    (set, get) => ({
      currentStep: 1,
      formData: { ...EMPTY_CAR_FORM },
      isDraft: false,
      savedAt: null,

      setStep: (step) => set({ currentStep: step }),

      nextStep: () => {
        const { currentStep } = get()
        if (currentStep < 5) {
          set({ currentStep: currentStep + 1, isDraft: true })
        }
      },

      prevStep: () => {
        const { currentStep } = get()
        if (currentStep > 1) {
          set({ currentStep: currentStep - 1 })
        }
      },

      updateField: (field, value) => get().updateFields({ [field]: value }),

      updateFields: (patch) => {
        set((state) => ({ formData: { ...state.formData, ...patch }, isDraft: true, savedAt: Date.now() }))
      },

      draftOperationId: () => {
        const current = get().formData.operationId
        if (current) return current
        const operationId = Crypto.randomUUID()
        set((state) => ({ formData: { ...state.formData, operationId } }))
        return operationId
      },

      keepUploadedUrl: (uri, url) => {
        set((state) => ({ formData: { ...state.formData, images: withUploadedUrl(state.formData.images, uri, url) } }))
      },

      forgetUploadedUrls: () => {
        set((state) => ({ formData: { ...state.formData, images: withoutUploadedUrls(state.formData.images) } }))
      },

      resetForm: () => set({ currentStep: 1, formData: { ...EMPTY_CAR_FORM }, isDraft: false, savedAt: null }),
    }),
    {
      name: 'car-wizard-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ formData, currentStep, isDraft, savedAt }) => ({ formData, currentStep, isDraft, savedAt }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<CarWizardState>
        const mergedFormData = sanitizeCarDraftForm({
          ...currentState.formData,
          ...(persisted.formData ?? {}),
        })
        return {
          ...currentState,
          ...persisted,
          formData: mergedFormData,
        }
      },
    }
  )
)
