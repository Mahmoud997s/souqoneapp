import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Crypto from 'expo-crypto'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { withoutUploadedUrls, withUploadedUrl, type FormPhoto } from '../utils/imageUpload'

/** What every section's form holds, whatever else it asks for. */
export interface ListingForm {
  images: FormPhoto[]
  title?: string
  description?: string
  /** Set when the draft is first sent, so sending it again publishes it once. */
  operationId?: string
  version?: number
}

/** Where an ad is and how it is reached, which every section asks for. */
export interface ListingPlace {
  governorateId: number | null
  wilayaId: number | null
  governorateName: string
  wilayaName: string
  latitude: number | null
  longitude: number | null
  /** The number is always the owner's account phone; this only shows the WhatsApp button. */
  whatsappEnabled: boolean
}

export const EMPTY_LISTING_PLACE: ListingPlace = {
  governorateId: null,
  wilayaId: null,
  governorateName: '',
  wilayaName: '',
  latitude: null,
  longitude: null,
  whatsappEnabled: false,
}

export type FlaggedPhoto = FormPhoto & { isPrimary?: boolean }

/** The new forms have no cover flag: the first photo is the cover. */
export const coverFirst = (photos: readonly FlaggedPhoto[]): FormPhoto[] =>
  [...photos]
    .sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)))
    .map(({ isPrimary: _isPrimary, ...photo }) => photo)

/**
 * A draft read from an earlier build's shape, worth resuming only when it holds something. `empty`
 * stands for the fields that build did not have.
 */
export function readDraft<Form extends ListingForm>(
  formData: object,
  savedStep: number | undefined,
  empty: Form,
  hasData: (draft: { currentStep: number; formData: Form }) => boolean,
) {
  const currentStep = savedStep ?? 1
  return { formData, currentStep, isDraft: hasData({ currentStep, formData: { ...empty, ...formData } }) }
}

export interface ListingDraftState<Form extends ListingForm> {
  currentStep: number
  formData: Form
  isDraft: boolean
  /** When the draft last changed. */
  savedAt: number | null

  setStep: (step: number) => void
  nextStep: () => void
  prevStep: () => void
  updateField: <Key extends keyof Form>(field: Key, value: Form[Key]) => void
  updateFields: (patch: Partial<Form>) => void
  resetForm: () => void
  /** The id this draft is saved under: the server answers a repeat with the listing it already made. */
  draftOperationId: () => string
  keepUploadedUrl: (uri: string, url: string) => void
  forgetUploadedUrls: () => void
}

interface DraftStoreOptions<Form> {
  /** The key the draft is saved under on the device. */
  name: string
  empty: Form
  /** How many steps the form has, the review with them. */
  steps: number
  /** Drops values a saved draft holds that the form no longer takes. */
  sanitize: (form: Form) => Form
  /** Reads a draft an earlier version of the app saved in another shape. */
  readSaved?: (saved: object) => object
  /** The version an earlier build stamped on this key, without which its drafts are not read. */
  savedVersion?: number
}

/** The new ad of one section, saved on the device as it is written. */
export function createListingDraftStore<Form extends ListingForm>(options: DraftStoreOptions<Form>) {
  const { name, empty, steps, sanitize, readSaved = (saved: object) => saved, savedVersion = 0 } = options
  return create<ListingDraftState<Form>>()(
    persist(
      (set, get) => ({
        currentStep: 1,
        formData: { ...empty },
        isDraft: false,
        savedAt: null,

        setStep: (step) => set({ currentStep: step }),
        nextStep: () => {
          const { currentStep } = get()
          if (currentStep < steps) set({ currentStep: currentStep + 1, isDraft: true })
        },
        prevStep: () => set((state) => ({ currentStep: Math.max(state.currentStep - 1, 1) })),
        updateField: (field, value) => get().updateFields({ [field]: value } as unknown as Partial<Form>),
        updateFields: (patch) =>
          set((state) => ({ formData: { ...state.formData, ...patch }, isDraft: true, savedAt: Date.now() })),
        resetForm: () => set({ currentStep: 1, formData: { ...empty }, isDraft: false, savedAt: null }),
        draftOperationId: () => {
          const current = get().formData.operationId
          if (current) return current
          const operationId = Crypto.randomUUID()
          set((state) => ({ formData: { ...state.formData, operationId } }))
          return operationId
        },
        keepUploadedUrl: (uri, url) =>
          set((state) => ({
            formData: { ...state.formData, images: withUploadedUrl(state.formData.images, uri, url) },
          })),
        forgetUploadedUrls: () =>
          set((state) => ({ formData: { ...state.formData, images: withoutUploadedUrls(state.formData.images) } })),
      }),
      {
        name,
        version: savedVersion,
        // Every shape is read by `readSaved`, whatever its version says.
        migrate: (saved) => saved,
        storage: createJSONStorage(() => AsyncStorage),
        partialize: ({ formData, currentStep, isDraft, savedAt }) => ({ formData, currentStep, isDraft, savedAt }),
        merge: (persistedState, currentState) => {
          const persisted = readSaved((persistedState ?? {}) as object) as Partial<ListingDraftState<Form>>
          const formData = sanitize({ ...currentState.formData, ...persisted.formData })
          return { ...currentState, ...persisted, formData }
        },
      },
    ),
  )
}

export type ListingDraftStore<Form extends ListingForm> = ReturnType<typeof createListingDraftStore<Form>>
