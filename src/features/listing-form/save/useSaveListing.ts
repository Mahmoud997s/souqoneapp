import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import type { ListingForm } from '../../../store/listingDraftStore'
import { toastService } from '../../../store/toastStore'
import { getApiErrorCode } from '../../../utils/apiError'
import { handlePublishMutationError, showPublishErrorDialog } from '../../../utils/publishErrorDialog'
import { logWarn } from '../../../utils/safeLog'
import { forgetOwnNewListing, rememberOwnNewListing } from '../../home/store/ownNewListingStore'
import type { ListingSection } from '../section'
import type { Upload } from '../ui/UploadOverlay'
import { validateAllSteps } from '../validateStep'
import type { SaveTarget } from './targets'
import { LostPhotoError, uploadPhotos } from './uploadPhotos'

export interface SavedListing {
  listingId: string
  isEdit: boolean
}

export interface UseSaveListingOptions {
  onFieldErrors: (errors: Record<string, string>, step: number | null) => void
  onSaved: (saved: SavedListing) => void
}

/** Sends the whole ad, its photos' URLs in order, in one request. */
async function sendListing<Form extends ListingForm>(
  section: ListingSection<Form>,
  target: SaveTarget<Form>,
  urls: string[],
): Promise<SavedListing> {
  target.prepare()
  const opened = target.opened()

  if (opened) {
    await section.api.update(opened.listingId, target.read(), urls, opened.form)
    // The feed shows an edited listing as saved, so it leaves the top of the home.
    forgetOwnNewListing(opened.listingId)
    return { listingId: opened.listingId, isEdit: true }
  }
  const response = await section.api.create(target.read(), urls)
  // The new listing stays on top of its owner's home for this session.
  rememberOwnNewListing(section.entityType, response, useAuthStore.getState().user?.id)
  return { listingId: response.data?.id ?? '', isEdit: false }
}

async function refetchVersion<Form extends ListingForm>(
  section: ListingSection<Form>,
  target: SaveTarget<Form>,
  listingId: string,
): Promise<void> {
  const listing = (await section.api.read(listingId)) as { version?: number }
  if (typeof listing?.version === 'number') target.refetchedVersion(listing.version)
}

interface SaveFailure<Form extends ListingForm> {
  error: unknown
  section: ListingSection<Form>
  target: SaveTarget<Form>
  options: UseSaveListingOptions
  onRetry: () => void
}

function reportSaveError<Form extends ListingForm>({ error, section, target, options, onRetry }: SaveFailure<Form>): void {
  // The server no longer takes a file it gave us: the next try sends the photos again.
  if (getApiErrorCode(error) === 'FILE_URL_NOT_ALLOWED') target.forgetUploadedUrls()
  const opened = target.opened()
  handlePublishMutationError({
    error,
    isEdit: Boolean(opened),
    fallbackMessage: opened ? 'تعذر تحديث الإعلان، يرجى التحقق من المدخلات' : 'تعذر نشر الإعلان، يرجى التحقق من المدخلات',
    onRetry,
    onRefetchVersion: opened ? () => refetchVersion(section, target, opened.listingId) : undefined,
    mapBackendErrors: section.mapBackendErrors,
    onFieldErrors: options.onFieldErrors,
  })
}

/** A form's publish and save: upload what is not uploaded yet, then one request. */
export function useSaveListing<Form extends ListingForm>(
  section: ListingSection<Form>,
  target: SaveTarget<Form>,
  options: UseSaveListingOptions,
) {
  const queryClient = useQueryClient()
  const lock = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 })

  const upload = () =>
    uploadPhotos(target.read().images, {
      filePrefix: section.filePrefix,
      onUploaded: target.keepUploadedUrl,
      onProgress: (done, total) => setUploadProgress({ done, total }),
    })

  const uploadThenSend = async (): Promise<void> => {
    let photoUrls: string[]
    try {
      photoUrls = await upload()
    } catch (error) {
      logWarn('useSaveListing:Upload', error)
      const fallbackMessage = error instanceof LostPhotoError ? error.message : 'فشل رفع إحدى الصور، يرجى المحاولة مجدداً'
      showPublishErrorDialog({ error, fallbackMessage, onRetry: save })
      return
    }
    try {
      const saved = await sendListing(section, target, photoUrls)
      await section.invalidate(queryClient, saved.listingId || undefined)
      target.finish()
      options.onSaved(saved)
      toastService.show({ kind: 'success', title: saved.isEdit ? 'تم حفظ التعديلات' : 'تم نشر إعلانك' })
    } catch (error) {
      reportSaveError({ error, section, target, options, onRetry: save })
    }
  }

  async function save(): Promise<void> {
    if (lock.current) return
    const check = validateAllSteps(section.definition, target.read())
    if (!check.isValid) {
      options.onFieldErrors(check.errors, check.invalidStep)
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
