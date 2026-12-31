import { useCarWizardStore } from '../../../../store/carWizardStore'
import { useCarEditStore } from './editStore'
import type { CarSaveTarget } from './useSaveCar'

const draft = () => useCarWizardStore.getState()
const edit = () => useCarEditStore.getState()

export const carDraftTarget: CarSaveTarget = {
  read: () => draft().formData,
  // Sending the same draft twice publishes it once.
  prepare: () => void draft().draftOperationId(),
  opened: () => null,
  keepUploadedUrl: (uri, url) => draft().keepUploadedUrl(uri, url),
  forgetUploadedUrls: () => draft().forgetUploadedUrls(),
  refetchedVersion: () => undefined,
  finish: () => draft().resetForm(),
}

export const carEditTarget: CarSaveTarget = {
  read: () => edit().form,
  prepare: () => undefined,
  opened: () => (edit().listingId ? { listingId: edit().listingId, form: edit().opened } : null),
  keepUploadedUrl: (uri, url) => edit().keepUploadedUrl(uri, url),
  forgetUploadedUrls: () => edit().forgetUploadedUrls(),
  refetchedVersion: (version) => edit().updateFields({ version }),
  finish: () => useCarEditStore.setState((state) => ({ opened: state.form })),
}
