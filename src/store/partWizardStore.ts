import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { endEditAction, type DraftAside } from './draftAside';
import { sanitizePartDraftForm } from '../constants/options/sanitizeDraft';
import {
  ReconciliationLedger,
  deserializeLedger,
  serializeLedger,
} from '../utils/imageReconciliation';

export type PartDealType = 'SALE' | 'WANTED'

/**
 * Resolves a safe spare part dealType for edit prefill.
 * Keeps valid parts deal types ('SALE' | 'WANTED'); otherwise returns '' so step 1 prompts the user.
 */
export function resolvePartDealType(value: unknown): PartDealType | '' {
  return value === 'SALE' || value === 'WANTED' ? value : ''
}

export type PartCategoryValue =
  | 'ENGINE' | 'BODY' | 'ELECTRICAL' | 'SUSPENSION' | 'BRAKES'
  | 'INTERIOR' | 'TIRES' | 'BATTERIES' | 'OILS' | 'ACCESSORIES' | 'OTHER'

export type PartConditionValue = 'NEW' | 'USED' | 'REFURBISHED'

export type WarrantyDurationValue =
  | 'ONE_MONTH' | 'THREE_MONTHS' | 'SIX_MONTHS' | 'ONE_YEAR' | 'TWO_YEARS'

export type QuantityRangeValue =
  | 'ONE' | 'TWO_TO_FIVE' | 'SIX_TO_TEN' | 'ELEVEN_TO_TWENTY'
  | 'TWENTY_TO_FIFTY' | 'FIFTY_TO_HUNDRED' | 'OVER_HUNDRED'

export type CompatibleVehicleType = 'CAR' | 'BUS' | 'EQUIPMENT'

export interface PartImageItem {
  uri: string
  isPrimary?: boolean
}

export interface PartExistingImage {
  id: string
  url: string
  isPrimary?: boolean
}

export interface PartFormData {
  dealType: PartDealType | ''
  partCategory: PartCategoryValue | null
  condition: PartConditionValue | null
  isOriginal: boolean | null

  images: PartImageItem[]
  existingImages: PartExistingImage[]
  removedImageIds: string[]
  imageLedger: ReconciliationLedger | null

  title: string
  description: string
  partNumber: string
  quantity: QuantityRangeValue | null
  hasWarranty: boolean
  warrantyDuration: WarrantyDurationValue | null

  compatibleVehicleTypes: CompatibleVehicleType[]
  compatibleMakes: string[]
  compatibleModels: string[]
  yearFrom: number | null
  yearTo: number | null

  price: number | null
  isPriceNegotiable: boolean
  currency: 'OMR'
  governorateId: number | null
  wilayaId: number | null
  governorateNameAr: string
  wilayaNameAr: string
  latitude: number | null
  longitude: number | null
  whatsappEnabled: boolean

  editMode: boolean
  editListingId: string | null
  version: number
}

export const defaultPartFormData: PartFormData = {
  dealType: '',
  partCategory: 'ENGINE',
  condition: null,
  isOriginal: true,

  images: [],
  existingImages: [],
  removedImageIds: [],
  imageLedger: null,

  title: '',
  description: '',
  partNumber: '',
  quantity: null,
  hasWarranty: false,
  warrantyDuration: null,

  compatibleVehicleTypes: [],
  compatibleMakes: [],
  compatibleModels: [],
  yearFrom: null,
  yearTo: null,

  price: null,
  isPriceNegotiable: false,
  currency: 'OMR',
  governorateId: null,
  wilayaId: null,
  governorateNameAr: '',
  wilayaNameAr: '',
  latitude: null,
  longitude: null,
  whatsappEnabled: false,

  editMode: false,
  editListingId: null,
  version: 0,
}

export type PersistedPartFormData = Omit<PartFormData, 'editMode' | 'editListingId' | 'version'>;

export interface PartWizardPersistedState {
  formData: PersistedPartFormData;
  currentStep: number;
}

type PartDraft = Pick<PartWizardState, 'formData' | 'currentStep'>

export interface PartWizardState extends DraftAside<PartDraft> {
  formData: PartFormData
  currentStep: number

  setField: <K extends keyof PartFormData>(field: K, value: PartFormData[K]) => void
  setFields: (fields: Partial<PartFormData>) => void
  setImageLedger: (ledger: ReconciliationLedger | null) => void

  setEditMode: (id: string, data: Partial<PartFormData>) => void
  reset: () => void

  setLocation: (
    governorateId: number,
    wilayaId: number,
    governorateNameAr: string,
    wilayaNameAr: string
  ) => void

  nextStep: () => void
  prevStep: () => void
  goToStep: (step: number) => void
}

export function mergePartWizardState(persistedState: unknown, currentState: PartWizardState): PartWizardState {
  const typedPersistedState = persistedState as PartWizardPersistedState | undefined;
  const persistedFormData: Partial<PersistedPartFormData> = typedPersistedState?.formData || {};

  // If a persisted imageLedger had an edit listingId, but we are hydrating into create mode (editMode: false),
  // strip the stale listingId to avoid cross-listing mutations on restart.
  let hydratedLedger = persistedFormData.imageLedger ? deserializeLedger(persistedFormData.imageLedger) : null;
  if (hydratedLedger && !currentState.formData.editMode) {
    hydratedLedger = {
      ...hydratedLedger,
      listingId: undefined,
    };
  }

  return {
    ...currentState,
    ...typedPersistedState,
    formData: {
      ...defaultPartFormData,
      ...persistedFormData,
      imageLedger: hydratedLedger,
      editMode: false,
      editListingId: null,
      version: 0,
    },
  };
}

const draftOf = ({ formData, currentStep }: PartWizardState): PartDraft => ({ formData, currentStep })

export const usePartWizardStore = create<PartWizardState>()(
  persist(
    (set, get) => ({
      formData: defaultPartFormData,
      currentStep: 1,
      asideDraft: null,

      setField: (field, value) => set((state) => ({
        formData: {
          ...state.formData,
          [field]: value
        }
      })),

      setFields: (fields) => set((state) => ({
        formData: {
          ...state.formData,
          ...fields
        }
      })),

      setImageLedger: (ledger) => set((state) => ({
        formData: {
          ...state.formData,
          imageLedger: ledger,
        }
      })),

      // An edit starts from an empty form, so nothing typed in the draft reaches the published ad.
      setEditMode: (id, data) => set((state) => ({
        asideDraft: state.asideDraft ?? draftOf(state),
        currentStep: 1,
        formData: {
          ...defaultPartFormData,
          ...data,
          dealType: resolvePartDealType(data.dealType ?? defaultPartFormData.dealType),
          editMode: true,
          editListingId: id,
          version: data.version ?? defaultPartFormData.version
        }
      })),

      endEdit: endEditAction(set, get),

      reset: () => {
        // After an edit, the add form goes back to what was waiting.
        if (get().asideDraft) return get().endEdit()
        set({ formData: defaultPartFormData, currentStep: 1 })
      },

      setLocation: (governorateId, wilayaId, governorateNameAr, wilayaNameAr) => set((state) => ({
        formData: {
          ...state.formData,
          governorateId,
          wilayaId,
          governorateNameAr,
          wilayaNameAr
        }
      })),

      nextStep: () => set((state) => ({ currentStep: state.currentStep + 1 })),
      prevStep: () => set((state) => ({ currentStep: Math.max(1, state.currentStep - 1) })),
      goToStep: (step) => set({ currentStep: step }),
    }),
    {
      name: 'part-wizard-draft',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState: any, version: number) => {
        if (!version || version < 1) {
          return {
            ...persistedState,
            formData: {
              ...defaultPartFormData,
              ...(persistedState?.formData || {}),
              imageLedger: null,
            },
          };
        }
        return persistedState;
      },
      partialize: (state): PartWizardPersistedState => {
        const { formData, currentStep } = state.asideDraft ?? draftOf(state);
        const { editMode, editListingId, version, ...draftableData } = formData;
        return {
          formData: {
            ...draftableData,
            imageLedger: draftableData.imageLedger
              ? JSON.parse(serializeLedger(draftableData.imageLedger))
              : null,
          },
          currentStep,
        };
      },
      merge: (persistedState, currentState) => {
        const merged = mergePartWizardState(persistedState, currentState);
        return {
          ...merged,
          formData: sanitizePartDraftForm(merged.formData),
        };
      },
    }
  )
);
