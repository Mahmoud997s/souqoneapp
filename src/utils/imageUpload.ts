import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { logWarn } from './safeLog'

export const MAX_UPLOAD_IMAGE_DIMENSION = 1600
export const UPLOAD_IMAGE_JPEG_QUALITY = 0.7
export const IMAGE_UPLOAD_CONCURRENCY = 3

export interface UploadableImageAsset {
  uri?: string
  width?: number
  height?: number
  mimeType?: string | null
  fileName?: string | null
}

export type UploadableImageInput = string | UploadableImageAsset

/** A photo in a form: a file on the device until it is uploaded, then it keeps the URL it was given. */
export type FormPhoto = UploadableImageAsset & { uri: string; uploadedUrl?: string }

function isRemoteUri(uri: string): boolean {
  return uri.startsWith('http://') || uri.startsWith('https://')
}

/** The URL the server already has for a photo: the one its upload gave, or its own when it is remote. */
export function uploadedUrlOf(photo: FormPhoto): string | undefined {
  return photo.uploadedUrl ?? (isRemoteUri(photo.uri) ? photo.uri : undefined)
}

export function withUploadedUrl(photos: readonly FormPhoto[], uri: string, uploadedUrl: string): FormPhoto[] {
  return photos.map((photo) => (photo.uri === uri ? { ...photo, uploadedUrl } : photo))
}

export function withoutUploadedUrls(photos: readonly FormPhoto[]): FormPhoto[] {
  return photos.map(({ uploadedUrl: _uploadedUrl, ...photo }) => photo)
}

function toJpegFileName(fileName?: string | null): string | undefined {
  if (!fileName) return undefined
  const dotIdx = fileName.lastIndexOf('.')
  const base = dotIdx > 0 ? fileName.slice(0, dotIdx) : fileName
  return `${base}.jpg`
}

/**
 * Resizes local images so the longest side is at most 1600px (never upscaling)
 * and re-encodes as JPEG at quality 0.7. Falls back to the original input on any error.
 */
export async function prepareImageForUpload(
  img: UploadableImageInput
): Promise<UploadableImageInput> {
  const uri = typeof img === 'string' ? img : img?.uri
  if (!uri || isRemoteUri(uri)) {
    return img
  }

  try {
    const context = ImageManipulator.manipulate(uri)

    if (
      typeof img === 'object' &&
      typeof img.width === 'number' &&
      typeof img.height === 'number' &&
      img.width > 0 &&
      img.height > 0 &&
      Math.max(img.width, img.height) > MAX_UPLOAD_IMAGE_DIMENSION
    ) {
      context.resize(
        img.width >= img.height
          ? { width: MAX_UPLOAD_IMAGE_DIMENSION }
          : { height: MAX_UPLOAD_IMAGE_DIMENSION }
      )
    }

    const rendered = await context.renderAsync()
    const saved = await rendered.saveAsync({
      compress: UPLOAD_IMAGE_JPEG_QUALITY,
      format: SaveFormat.JPEG,
    })

    if (typeof img === 'string') {
      return {
        uri: saved.uri,
        width: saved.width,
        height: saved.height,
        mimeType: 'image/jpeg',
      }
    }

    return {
      ...img,
      uri: saved.uri,
      width: saved.width,
      height: saved.height,
      mimeType: 'image/jpeg',
      fileName: toJpegFileName(img.fileName),
    }
  } catch (error) {
    logWarn('imageUpload:PrepareImage', error)
    return img
  }
}

/**
 * Runs async workers over items with bounded concurrency, preserving input order
 * and stopping new work immediately on the first rejection.
 */
export async function runWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return []

  const workerCount = Math.max(1, Math.min(limit, items.length))
  const results = new Array<R>(items.length)
  let nextIndex = 0
  let aborted = false

  const runWorker = async (): Promise<void> => {
    while (!aborted) {
      const index = nextIndex
      nextIndex += 1
      if (index >= items.length) return

      try {
        results[index] = await worker(items[index], index)
      } catch (error) {
        aborted = true
        throw error
      }
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()))
  return results
}
