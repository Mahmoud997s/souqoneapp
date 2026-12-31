import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import * as Crypto from 'expo-crypto'
import { withUploadedUrl, withoutUploadedUrls } from '../utils/imageUpload'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { CarFormData, CarFormField } from '../types/carForm.types'
import { sanitizeCarDraftForm } from '../constants/options/sanitizeDraft'
import { endEditAction, type DraftAside } from './draftAside'

type CarDraft = Pick<CarWizardState, 'formData' | 'currentStep' | 'isDraft'>

interface CarWizardState extends DraftAside<CarDraft> {
  currentStep: number
  formData: CarFormData
  isDraft: boolean

  // Actions
  setStep: (step: number) => void
  nextStep: () => void
  prevStep: () => void
  updateField: <K extends keyof CarFormData>(field: K, value: CarFormData[K]) => void
  updateFields: (patch: Partial<CarFormData>) => void
  resetForm: () => void
  setEditMode: (listingId: string, initialData: Partial<CarFormData>) => void
  /** The id this draft is saved under: the server answers a repeat with the listing it already made. */
  draftOperationId: () => string
  keepUploadedUrl: (uri: string, url: string) => void
  forgetUploadedUrls: () => void
}

const initialFormData: CarFormData = {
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

const draftOf = ({ formData, currentStep, isDraft }: CarWizardState): CarDraft => ({ formData, currentStep, isDraft })

/** The car wizard's images step (step 2); an edit can open straight on it. */
export const CAR_WIZARD_IMAGES_STEP = 2

export const useCarWizardStore = create<CarWizardState>()(
  persist(
    (set, get) => ({
      currentStep: 1,
      formData: { ...initialFormData },
      isDraft: false,
      asideDraft: null,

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
        set((state) => ({ formData: { ...state.formData, ...patch }, isDraft: true }))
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

      endEdit: endEditAction(set, get),

      resetForm: () => {
        // After an edit, the add form goes back to what was waiting.
        if (get().asideDraft) return get().endEdit()
        set({
          currentStep: 1,
          formData: { ...initialFormData },
          isDraft: false,
        })
      },

      setEditMode: (listingId, initialData) => {
        set((state) => ({
          asideDraft: state.asideDraft ?? draftOf(state),
          currentStep: 1,
          isDraft: false,
          formData: {
            ...initialFormData,
            ...initialData,
            editMode: true,
            editListingId: listingId,
          },
        }))
      },
    }),
    {
      name: 'car-wizard-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => state.asideDraft ?? draftOf(state),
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
