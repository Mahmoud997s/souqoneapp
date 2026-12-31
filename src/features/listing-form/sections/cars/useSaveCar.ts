import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { listingsApi } from '../../../../api/listings'
import { useAuthStore } from '../../../../store/authStore'
import { toastService } from '../../../../store/toastStore'
import type { CarFormData } from '../../../../types/carForm.types'
import { buildCarEditPayload, buildCarListingPayload } from '../../../../utils/cars/carWizardSubmitHelpers'
import { getApiErrorCode } from '../../../../utils/apiError'
import { handlePublishMutationError, showPublishErrorDialog } from '../../../../utils/publishErrorDialog'
import { invalidateCarListingQueries } from '../../../../utils/query-keys/carQueryKeys'
import { logWarn } from '../../../../utils/safeLog'
import { forgetOwnNewListing, rememberOwnNewListing } from '../../../home/store/ownNewListingStore'
import { uploadPhotos } from '../../save/uploadPhotos'
import type { Upload } from '../../ui/UploadOverlay'
import { mapCarBackendErrors } from './backendErrors'
import { validateAllCarStepsBeforeSubmit } from './validate'

export interface SavedCar {
  listingId: string
  isEdit: boolean
}

/** The ad a save reads and writes: the new ad's draft, or an edit of a published one. */
export interface CarSaveTarget {
  read: () => CarFormData
  /** The ad as it opened; absent for a new ad. */
  opened: () => { listingId: string; form: CarFormData } | null
  /** Called before the ad is sent. */
  prepare: () => void
  keepUploadedUrl: (uri: string, url: string) => void
  forgetUploadedUrls: () => void
  refetchedVersion: (version: number) => void
  /** Called once the server holds what was sent. */
  finish: () => void
}

export interface UseSaveCarOptions {
  onFieldErrors: (errors: Record<string, string>, step: number | null) => void
  onSaved: (saved: SavedCar) => void
}

/** Sends the whole ad, its photos' URLs in order, in one request. */
async function sendCar(target: CarSaveTarget, urls: string[]): Promise<SavedCar> {
  target.prepare()
  const opened = target.opened()

  if (opened) {
    await listingsApi.update(opened.listingId, buildCarEditPayload(target.read(), urls, opened.form))
    // The feed shows an edited listing as saved, so it leaves the top of the home.
    forgetOwnNewListing(opened.listingId)
    return { listingId: opened.listingId, isEdit: true }
  }
  const response = await listingsApi.create(buildCarListingPayload(target.read(), urls))
  // The new listing stays on top of its owner's home for this session.
  rememberOwnNewListing('CAR', response, useAuthStore.getState().user?.id)
  return { listingId: response.data?.id ?? '', isEdit: false }
}

async function refetchVersion(target: CarSaveTarget, listingId: string): Promise<void> {
  const response = await listingsApi.getById(listingId)
  const listing = ((response as { data?: { version?: number } })?.data ?? response) as { version?: number }
  if (typeof listing?.version === 'number') target.refetchedVersion(listing.version)
}

function reportSaveError(
  error: unknown,
  target: CarSaveTarget,
  options: UseSaveCarOptions,
  onRetry: () => void,
): void {
  // The server no longer takes a file it gave us: the next try sends the photos again.
  if (getApiErrorCode(error) === 'FILE_URL_NOT_ALLOWED') target.forgetUploadedUrls()
  const opened = target.opened()
  handlePublishMutationError({
    error,
    isEdit: Boolean(opened),
    fallbackMessage: opened ? 'تعذر تحديث الإعلان، يرجى التحقق من المدخلات' : 'تعذر نشر الإعلان، يرجى التحقق من المدخلات',
    onRetry,
    onRefetchVersion: opened ? () => refetchVersion(target, opened.listingId) : undefined,
    mapBackendErrors: mapCarBackendErrors,
    onFieldErrors: options.onFieldErrors,
  })
}

/** The car form's publish and save: upload what is not uploaded yet, then one request. */
export function useSaveCar(target: CarSaveTarget, options: UseSaveCarOptions) {
  const queryClient = useQueryClient()
  const lock = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 })

  const upload = () =>
    uploadPhotos(target.read().images, {
      filePrefix: 'car',
      onUploaded: target.keepUploadedUrl,
      onProgress: (done, total) => setUploadProgress({ done, total }),
    })

  const uploadThenSend = async (): Promise<void> => {
    let photoUrls: string[]
    try {
      photoUrls = await upload()
    } catch (error) {
      logWarn('useSaveCar:Upload', error)
      showPublishErrorDialog({ error, fallbackMessage: 'فشل رفع إحدى الصور، يرجى المحاولة مجدداً', onRetry: save })
      return
    }
    try {
      const saved = await sendCar(target, photoUrls)
      await invalidateCarListingQueries(queryClient, saved.listingId || undefined)
      target.finish()
      options.onSaved(saved)
      toastService.show({ kind: 'success', title: saved.isEdit ? 'تم حفظ التعديلات' : 'تم نشر إعلانك' })
    } catch (error) {
      reportSaveError(error, target, options, save)
    }
  }

  async function save(): Promise<void> {
    if (lock.current) return
    const check = validateAllCarStepsBeforeSubmit(target.read())
    if (!check.isValid) {
      options.onFieldErrors(check.errors as Record<string, string>, check.invalidStep)
      return
    }
    lock.current = true
    setUploadProgress({ done: 0, total: 0 })
    setIsSubmitting(true)
    try {
      await uploadThenSend()
    } finally {
      lock.current = false
      setIsSubmitting(false)
    }
  }

  const sending: Upload | null = isSubmitting ? { ...uploadProgress, isEdit: Boolean(target.opened()) } : null

  return { save, isSubmitting, sending }
}
