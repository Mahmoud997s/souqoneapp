import { PartFormData, PartImageItem } from '../../store/partWizardStore'
import { Part } from '../../types/listing.types'
import { uploadsApi } from '../../api/uploads'
import { buildUploadFilePayload } from '../fileUploadHelper'
import { appendFilePart } from '../upload/appendFilePart'
import {
  IMAGE_UPLOAD_CONCURRENCY,
  prepareImageForUpload,
  runWithConcurrency,
} from '../imageUpload'
import { logWarn } from '../safeLog'

export type PartSubmitPayload = Partial<Omit<Part, 'images'>> & {
  images?: string[]
}

/**
 * Uploads local part images before POST /parts so create is atomic.
 */
export async function uploadPartImagesForCreate(
  images: PartImageItem[] | undefined,
): Promise<string[]> {
  if (!images || images.length === 0) return []

  const results = await runWithConcurrency(
    images,
    IMAGE_UPLOAD_CONCURRENCY,
    async (img) => {
      const uri = img?.uri
      if (!uri) return null
      if (uri.startsWith('http://') || uri.startsWith('https://')) {
        return uri
      }
      try {
        const prepared = await prepareImageForUpload(img)
        const filePayload = buildUploadFilePayload(prepared, 'part')
        if (!filePayload) return null
        const data = new FormData()
        appendFilePart(data, 'file', filePayload)
        const res = await uploadsApi.single(data)
        return res.data?.url ?? null
      } catch (err: unknown) {
        logWarn('PartsNew:UploadImage', err)
        throw err
      }
    },
  )

  return results.filter((url): url is string => typeof url === 'string' && url.length > 0)
}

/**
 * Builds the backend CreatePartDto / UpdatePartDto payload from PartFormData.
 */
export function buildPartListingPayload(
  formData: PartFormData,
  finalImageUrls: string[] = []
): PartSubmitPayload {
  return {
    title: formData.title.trim(),
    description: formData.description.trim(),
    dealType: formData.dealType === 'SALE' || formData.dealType === 'WANTED' ? formData.dealType : undefined,
    partCategory: formData.partCategory ?? undefined,
    condition: formData.condition ?? undefined,
    partNumber: formData.partNumber ? formData.partNumber.trim() : undefined,
    compatibleMakes:
      formData.compatibleMakes && formData.compatibleMakes.length > 0
        ? formData.compatibleMakes
        : undefined,
    compatibleModels:
      formData.compatibleModels && formData.compatibleModels.length > 0
        ? formData.compatibleModels
        : undefined,
    yearFrom: formData.yearFrom != null ? Number(formData.yearFrom) : undefined,
    yearTo: formData.yearTo != null ? Number(formData.yearTo) : undefined,
    isOriginal: formData.isOriginal != null ? formData.isOriginal : undefined,
    price: formData.price != null ? Number(formData.price) : 0,
    currency: formData.currency || 'OMR',
    isPriceNegotiable: Boolean(formData.isPriceNegotiable),
    governorateId: formData.governorateId != null ? Number(formData.governorateId) : undefined,
    wilayaId: formData.wilayaId != null ? Number(formData.wilayaId) : undefined,
    latitude: formData.latitude != null ? formData.latitude : undefined,
    longitude: formData.longitude != null ? formData.longitude : undefined,
    whatsappEnabled: formData.whatsappEnabled === true,
    hasWarranty: formData.hasWarranty,
    warrantyDuration:
      formData.hasWarranty && formData.warrantyDuration ? formData.warrantyDuration : undefined,
    quantity: formData.quantity || undefined,
    compatibleVehicleTypes:
      formData.compatibleVehicleTypes && formData.compatibleVehicleTypes.length > 0
        ? formData.compatibleVehicleTypes
        : undefined,
    ...(!formData.editMode && finalImageUrls.length > 0
      ? { images: finalImageUrls }
      : {}),
  }
}
