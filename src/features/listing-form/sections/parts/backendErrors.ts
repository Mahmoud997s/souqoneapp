import { createBackendErrorMapper } from '../../save/backendErrors'
import { PART_FIELD_ARABIC_FALLBACKS, PART_FIELD_STEP_MAP } from './definition'

/** Which field an Arabic message that names none speaks of. */
const ARABIC_PART_MESSAGE_FIELD_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/نوع الإعلان|نوع الإدراج/, 'dealType'],
  [/العنوان/, 'title'],
  [/الوصف/, 'description'],
  [/صورة|الصور/, 'images'],
  [/فئة القطعة/, 'partCategory'],
  [/حالة القطعة/, 'condition'],
  [/أصلي/, 'isOriginal'],
  [/الضمان/, 'warrantyDuration'],
  [/سنة النهاية/, 'yearTo'],
  [/سنة/, 'yearFrom'],
  [/السعر/, 'price'],
  [/المحافظة/, 'governorateId'],
  [/الولاية/, 'wilayaId'],
]

export const mapPartBackendErrors = createBackendErrorMapper({
  steps: PART_FIELD_STEP_MAP,
  fallbacks: PART_FIELD_ARABIC_FALLBACKS,
  patterns: ARABIC_PART_MESSAGE_FIELD_PATTERNS,
})
