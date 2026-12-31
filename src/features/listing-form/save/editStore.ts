import { create } from 'zustand'
import { LISTING_STATUS_LABELS } from '../../../constants/listingStatus'
import type { ListingForm } from '../../../store/listingDraftStore'
import { withoutUploadedUrls, withUploadedUrl } from '../../../utils/imageUpload'
import type { PublishedListing } from '../section'

export interface ListingEditState<Form extends ListingForm> {
  /** Empty while no edit is open. */
  listingId: string
  /** How the ad stands, in the page's words. */
  statusLabel: string
  formData: Form
  /** The ad as it opened, which "undo" goes back to. */
  opened: Form
  open: (listing: PublishedListing) => void
  updateFields: (patch: Partial<Form>) => void
  keepUploadedUrl: (uri: string, url: string) => void
  forgetUploadedUrls: () => void
  revert: () => void
  close: () => void
}

const statusOf = (listing: PublishedListing) =>
  LISTING_STATUS_LABELS[listing.status as keyof typeof LISTING_STATUS_LABELS] ?? ''

/** One edit of a published ad. It lives in memory only and never touches the new ad's draft. */
export function createListingEditStore<Form extends ListingForm, Listing extends PublishedListing>(
  empty: Form,
  toForm: (listing: Listing) => Form,
  /** Where a section says how its ad stands in other words than an ad's status. */
  labelOf: (listing: Listing) => string = statusOf,
) {
  const closed = { listingId: '', statusLabel: '', formData: empty, opened: empty }
  return create<ListingEditState<Form>>()((set) => ({
    ...closed,
    open: (listing) => {
      const formData = toForm(listing as Listing)
      set({ listingId: listing.id, statusLabel: labelOf(listing as Listing), formData, opened: formData })
    },
    updateFields: (patch) => set((state) => ({ formData: { ...state.formData, ...patch } })),
    keepUploadedUrl: (uri, url) =>
      set((state) => ({ formData: { ...state.formData, images: withUploadedUrl(state.formData.images, uri, url) } })),
    forgetUploadedUrls: () =>
      set((state) => ({ formData: { ...state.formData, images: withoutUploadedUrls(state.formData.images) } })),
    revert: () => set((state) => ({ formData: state.opened })),
    close: () => set(closed),
  }))
}

export type ListingEditStore<Form extends ListingForm> = ReturnType<typeof createListingEditStore<Form, PublishedListing>>
