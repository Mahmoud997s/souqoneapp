import type { ListingForm } from '../../../store/listingDraftStore'
import type { ListingSection } from '../section'

/** The ad a save reads and writes: the new ad's draft, or an edit of a published one. */
export interface SaveTarget<Form> {
  read: () => Form
  /** The ad as it opened; absent for a new ad. */
  opened: () => { listingId: string; form: Form } | null
  /** Called before the ad is sent. */
  prepare: () => void
  keepUploadedUrl: (uri: string, url: string) => void
  forgetUploadedUrls: () => void
  refetchedVersion: (version: number) => void
  /** Called once the server holds what was sent. */
  finish: () => void
}

export function draftTarget<Form extends ListingForm>({ draft }: ListingSection<Form>): SaveTarget<Form> {
  const state = () => draft.getState()
  return {
    read: () => state().formData,
    // Sending the same draft twice publishes it once.
    prepare: () => void state().draftOperationId(),
    opened: () => null,
    keepUploadedUrl: (uri, url) => state().keepUploadedUrl(uri, url),
    forgetUploadedUrls: () => state().forgetUploadedUrls(),
    refetchedVersion: () => undefined,
    finish: () => state().resetForm(),
  }
}

export function editTarget<Form extends ListingForm>({ edit }: ListingSection<Form>): SaveTarget<Form> {
  const state = () => edit.getState()
  return {
    read: () => state().formData,
    prepare: () => undefined,
    opened: () => (state().listingId ? { listingId: state().listingId, form: state().opened } : null),
    keepUploadedUrl: (uri, url) => state().keepUploadedUrl(uri, url),
    forgetUploadedUrls: () => state().forgetUploadedUrls(),
    refetchedVersion: (version) => state().updateFields({ version } as Partial<Form>),
    finish: () => edit.setState((current) => ({ opened: current.formData })),
  }
}
