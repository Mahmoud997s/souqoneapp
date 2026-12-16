import { PartFormData } from '../../store/partWizardStore'
import { Part } from '../../types/listing.types'

export type PartSubmitPayload = Partial<Omit<Part, 'images'>> & {
  images?: string[]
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
