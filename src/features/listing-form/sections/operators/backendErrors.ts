import { createBackendErrorMapper } from '../../save/backendErrors'
import { OPERATOR_FIELD_ARABIC_FALLBACKS, OPERATOR_FIELD_STEP_MAP } from './definition'

/** A server's 400 answer, under the card's fields. */
export const mapOperatorBackendErrors = createBackendErrorMapper({
  steps: OPERATOR_FIELD_STEP_MAP,
  fallbacks: OPERATOR_FIELD_ARABIC_FALLBACKS,
  patterns: [
    [/رخص|شهاد/, 'certifications'],
    [/معد/, 'equipmentTypes'],
    [/(أجر|اجر).*ساع/, 'hourlyRate'],
    [/أجر|اجر/, 'dailyRate'],
    [/عنوان|مسمى/, 'title'],
    [/وصف|نبذ/, 'description'],
    [/خبر/, 'experienceYears'],
    [/محافظ/, 'governorateId'],
    [/ولاي/, 'wilayaId'],
    [/صور/, 'profileImageUrl'],
  ],
})
