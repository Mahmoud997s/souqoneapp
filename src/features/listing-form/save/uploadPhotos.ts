import { File } from 'expo-file-system'
import { uploadsApi } from '../../../api/uploads'
import { buildUploadFilePayload } from '../../../utils/fileUploadHelper'
import {
  IMAGE_UPLOAD_CONCURRENCY,
  prepareImageForUpload,
  runWithConcurrency,
  uploadedUrlOf,
  type FormPhoto,
} from '../../../utils/imageUpload'
import { appendFilePart } from '../../../utils/upload/appendFilePart'

export interface UploadPhotosOptions {
  filePrefix: string
  /** Called for each file the server takes, so the form keeps its URL even if a later one fails. */
  onUploaded: (uri: string, url: string) => void
  onProgress: (done: number, total: number) => void
}

/** A photo whose file the phone no longer holds: only removing it and adding it again helps. */
export class LostPhotoError extends Error {
  constructor(position: number) {
    super(`الصورة رقم ${position} ما عادت موجودة على جهازك، احذفها وأضفها من جديد`)
  }
}

const isLost = (photo: FormPhoto) => photo.uri.startsWith('file://') && !new File(photo.uri).exists

async function uploadOne(photo: FormPhoto, filePrefix: string): Promise<string> {
  const file = buildUploadFilePayload(await prepareImageForUpload(photo), filePrefix)
  if (!file) throw new Error('the photo has no file to send')
  const data = new FormData()
  appendFilePart(data, 'file', file)
  const url = (await uploadsApi.single(data)).data?.url
  if (!url) throw new Error('the upload was answered without a URL')
  return url
}

/**
 * The URL of every photo, in the order given. A photo that has one already is not sent, so trying
 * again sends only what failed. A failure is reported once the uploads under way have ended.
 * A photo whose file is gone is reported before anything is sent: preparing or uploading a missing
 * file can wait for ever instead of failing.
 */
export async function uploadPhotos(photos: readonly FormPhoto[], options: UploadPhotosOptions): Promise<string[]> {
  const pending = photos.filter((photo) => !uploadedUrlOf(photo))
  const lost = pending.find(isLost)
  if (lost) throw new LostPhotoError(photos.indexOf(lost) + 1)
  const sent = new Map<string, string>()
  const failures: unknown[] = []
  options.onProgress(0, pending.length)

  await runWithConcurrency(pending, IMAGE_UPLOAD_CONCURRENCY, async (photo) => {
    if (failures.length > 0) return
    try {
      const url = await uploadOne(photo, options.filePrefix)
      sent.set(photo.uri, url)
      options.onUploaded(photo.uri, url)
      options.onProgress(sent.size, pending.length)
    } catch (error) {
      failures.push(error)
    }
  })

  if (failures.length > 0) throw failures[0]
  return photos.map((photo) => uploadedUrlOf(photo) ?? (sent.get(photo.uri) as string))
}
