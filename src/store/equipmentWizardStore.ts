import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { endEditAction, type DraftAside } from './draftAside'
import { EquipmentFormData, EquipmentFormErrors, EquipmentFormField } from '../types/equipmentForm.types'
import { sanitizeEquipmentDraftForm } from '../constants/options/sanitizeDraft'
import { isSectionDealType } from '../constants/options/dealType'
import { validateEquipmentStep } from '../hooks/useEquipmentValidation'

type EquipmentDraft = Pick<EquipmentWizardState, 'formData' | 'currentStep'>

interface EquipmentWizardState extends DraftAside<EquipmentDraft> {
  currentStep: number
  formData: EquipmentFormData
  errors: EquipmentFormErrors

  // Actions
  setFormField: <K extends EquipmentFormField>(field: K, value: EquipmentFormData[K]) => void
  setFormData: (data: Partial<EquipmentFormData>) => void
  clearFieldError: (field: EquipmentFormField | string) => void
  validateStep: (step: number) => boolean
  nextStep: () => void
  prevStep: () => void
  goToStep: (step: number) => void
  resetDraft: () => void
  initEditMode: (listing: any) => void
}

const initialFormData: EquipmentFormData = {
  title: '',
  description: '',
  equipmentType: '',
  dealType: 'SALE',

  // Technical Specs
  make: '',
  model: '',
  year: '',
  condition: '',
  capacity: '',
  power: '',
  weight: '',
  hoursUsed: '',
  features: [],

  // Pricing
  price: '',
  dailyPrice: '',
  monthlyPrice: '',
  isPriceNegotiable: false,
  withOperator: false,
  deliveryAvailable: false,

  // Wanted Specific Fields
  budgetMin: '',
  budgetMax: '',
  rentalDuration: '',
  quantity: '1',
  siteDetails: '',

  // Location
  governorateId: null,
  wilayaId: null,
  governorate: '',
  city: '',
  latitude: null,
  longitude: null,

  // Contact
  whatsappEnabled: false,

  // Media
  images: [],
  existingImages: [],
  removedImageIds: [],

  // Meta
  editMode: false,
  editListingId: undefined,
}

/** The equipment wizard's images step (step 2); an edit can open straight on it. */
export const EQUIPMENT_WIZARD_IMAGES_STEP = 2

const draftOf = ({ formData, currentStep }: EquipmentWizardState): EquipmentDraft => ({ formData, currentStep })

export const useEquipmentWizardStore = create<EquipmentWizardState>()(
  persist(
    (set, get) => ({
      currentStep: 1,
      formData: initialFormData,
      errors: {},
      asideDraft: null,

      setFormField: (field, value) => {
        set((state) => {
          const newErrors = { ...state.errors }
          delete newErrors[field as string]
          return {
            formData: {
              ...state.formData,
              [field]: value,
            },
            errors: newErrors,
          }
        })
      },

      setFormData: (data) => {
        set((state) => ({
          formData: {
            ...state.formData,
            ...data,
          },
        }))
      },

      clearFieldError: (field) => {
        set((state) => {
          const newErrors = { ...state.errors }
          delete newErrors[field]
          return { errors: newErrors }
        })
      },

      validateStep: (step) => {
        const { formData } = get()
        const { isValid, errors } = validateEquipmentStep(step, formData)
        set({ errors })
        return isValid
      },

      nextStep: () => {
        const { currentStep, validateStep } = get()
        if (validateStep(currentStep)) {
          set({ currentStep: Math.min(currentStep + 1, 5) })
        }
      },

      prevStep: () => {
        set((state) => ({ currentStep: Math.max(state.currentStep - 1, 1) }))
      },

      goToStep: (step) => {
        set({ currentStep: Math.max(1, Math.min(step, 5)) })
      },

      endEdit: endEditAction(set, get, { errors: {} }),

      resetDraft: () => {
        // After an edit, the add form goes back to what was waiting.
        if (get().asideDraft) return get().endEdit()
        set({
          currentStep: 1,
          formData: initialFormData,
          errors: {},
        })
      },

      initEditMode: (listing) => {
        const existingImgs = Array.isArray(listing.images)
          ? listing.images.map((img: any) => (typeof img === 'string' ? { url: img } : img))
          : typeof listing.images === 'string'
          ? JSON.parse(listing.images).map((url: string) => ({ url }))
          : []

        set((state) => ({
          asideDraft: state.asideDraft ?? draftOf(state),
          currentStep: 1,
          errors: {},
          formData: {
            editMode: true,
            editListingId: listing.id,
            isDealTypeLocked: listing.status === 'RENTED',

            title: listing.title || '',
            description: listing.description || '',
            equipmentType: listing.equipmentType || '',
            dealType: isSectionDealType('equipment', listing.dealType) ? listing.dealType : '',

            make: listing.make || '',
            model: listing.model || '',
            year: listing.year ? String(listing.year) : '',
            condition: listing.condition || '',
            capacity: listing.capacity || '',
            power: listing.power || '',
            weight: listing.weight || '',
            hoursUsed: listing.hoursUsed !== undefined && listing.hoursUsed !== null ? String(listing.hoursUsed) : '',
            features: Array.isArray(listing.features) ? listing.features : [],

            price: listing.price !== undefined && listing.price !== null ? String(listing.price) : '',
            dailyPrice: listing.dailyPrice !== undefined && listing.dailyPrice !== null ? String(listing.dailyPrice) : '',
            monthlyPrice: listing.monthlyPrice !== undefined && listing.monthlyPrice !== null ? String(listing.monthlyPrice) : '',
            isPriceNegotiable: Boolean(listing.isPriceNegotiable),
            withOperator: Boolean(listing.withOperator),
            deliveryAvailable: Boolean(listing.deliveryAvailable),

            budgetMin: listing.budgetMin !== undefined && listing.budgetMin !== null ? String(listing.budgetMin) : '',
            budgetMax: listing.budgetMax !== undefined && listing.budgetMax !== null ? String(listing.budgetMax) : '',
            rentalDuration: listing.rentalDuration || '',
            quantity: listing.quantity ? String(listing.quantity) : '1',
            siteDetails: listing.siteDetails || '',

            governorateId: listing.governorateId ?? listing.governorateRef?.id ?? null,
            wilayaId: listing.wilayaId ?? listing.wilayaRef?.id ?? null,
            governorate: listing.governorateRef?.nameAr || listing.governorate || '',
            city: listing.wilayaRef?.nameAr || listing.city || '',
            latitude: listing.latitude || null,
            longitude: listing.longitude || null,

            whatsappEnabled: listing.whatsappEnabled === true,

            images: [],
            existingImages: existingImgs,
            removedImageIds: [],
          },
        }))
      },
    }),
    {
      name: 'souqone_equipment_wizard_draft',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => state.asideDraft ?? draftOf(state),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<EquipmentWizardState>
        // Earlier builds saved an edit in the draft's place: that is a published ad, not a draft.
        if (persisted.formData?.editMode) return currentState
        const mergedFormData = sanitizeEquipmentDraftForm({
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
