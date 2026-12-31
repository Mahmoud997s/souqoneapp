import type { OperatorFormData, OperatorPhoto } from '../../../../types/operatorForm.types'
import { optionalNumber } from '../../../../utils/formValues'
import { uploadedUrlOf } from '../../../../utils/imageUpload'
import type { FormValues } from '../../form/types'

export const operatorValues = (values: FormValues) => values as Partial<OperatorFormData>
export const portraitOf = (images: readonly OperatorPhoto[] = []) => images.find((photo) => photo.isPortrait)
export const licencePhotosOf = (images: readonly OperatorPhoto[] = []) => images.filter((photo) => !photo.isPortrait)

/** Where the server has a picture, or where the device has it until it is uploaded. */
const addressOf = (photo: OperatorPhoto) => uploadedUrlOf(photo) ?? photo.uri

function fileValues(form: Partial<OperatorFormData>) {
  const portrait = portraitOf(form.images)
  return {
    profileImageUrl: portrait ? addressOf(portrait) : undefined,
    certifications: [...(form.certifications ?? []), ...licencePhotosOf(form.images).map(addressOf)],
  }
}

function placeValues(form: Partial<OperatorFormData>) {
  return {
    governorateId: form.governorateId ?? undefined,
    wilayaId: form.wilayaId ?? undefined,
    latitude: form.latitude ?? undefined,
    longitude: form.longitude ?? undefined,
  }
}

/**
 * What the form holds, named and typed as the server receives it. The validator reads this while
 * the form is still being filled, and the publish payload is made from it.
 */
export function toOperatorValues(form: Partial<OperatorFormData>) {
  return {
    operatorType: form.operatorType || undefined,
    title: form.title?.trim() ?? '',
    description: form.description?.trim() ?? '',
    experienceYears: optionalNumber(form.experienceYears),
    equipmentTypes: form.equipmentTypes ?? [],
    specializations: form.specializations ?? [],
    ...fileValues(form),
    dailyRate: optionalNumber(form.dailyRate),
    hourlyRate: optionalNumber(form.hourlyRate),
    currency: 'OMR',
    isPriceNegotiable: Boolean(form.isPriceNegotiable),
    ...placeValues(form),
    whatsappEnabled: form.whatsappEnabled === true,
  }
}
