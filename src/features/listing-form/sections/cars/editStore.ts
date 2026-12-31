import { create } from 'zustand'
import { EMPTY_CAR_FORM } from '../../../../store/carWizardStore'
import type { CarFormData } from '../../../../types/carForm.types'
import type { CarDetailApi } from '../../../../types/carDetailApi.types'
import { withoutUploadedUrls, withUploadedUrl } from '../../../../utils/imageUpload'
import { carListingToFormData } from '../../../../utils/listing-forms/carListingToFormData'
import type { FormBinding } from '../../form/context'

export interface CarEditState {
  /** Empty while no edit is open. */
  listingId: string
  status: string
  form: CarFormData
  /** The ad as it opened, which "undo" goes back to. */
  opened: CarFormData
  open: (listing: CarDetailApi) => void
  updateFields: (patch: Partial<CarFormData>) => void
  keepUploadedUrl: (uri: string, url: string) => void
  forgetUploadedUrls: () => void
  revert: () => void
  close: () => void
}

const CLOSED = { listingId: '', status: '', form: EMPTY_CAR_FORM, opened: EMPTY_CAR_FORM }

/** One edit of a published ad. It lives in memory only and never touches the new ad's draft. */
export const useCarEditStore = create<CarEditState>()((set) => ({
  ...CLOSED,
  open: (listing) => {
    const form = carListingToFormData(listing)
    set({ listingId: listing.id, status: listing.status ?? '', form, opened: form })
  },
  updateFields: (patch) => set((state) => ({ form: { ...state.form, ...patch } })),
  keepUploadedUrl: (uri, url) =>
    set((state) => ({ form: { ...state.form, images: withUploadedUrl(state.form.images, uri, url) } })),
  forgetUploadedUrls: () =>
    set((state) => ({ form: { ...state.form, images: withoutUploadedUrls(state.form.images) } })),
  revert: () => set((state) => ({ form: state.opened })),
  close: () => set(CLOSED),
}))

export const carEditBinding: FormBinding = {
  isEdit: true,
  useValue: (select) => useCarEditStore((state) => select(state.form)),
  getValues: () => useCarEditStore.getState().form,
  set: (patch) => useCarEditStore.getState().updateFields(patch as Partial<CarFormData>),
}
