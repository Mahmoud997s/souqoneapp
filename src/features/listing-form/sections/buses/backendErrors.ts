import { createBackendErrorMapper } from '../../save/backendErrors'
import { BUS_FIELD_ARABIC_FALLBACKS, BUS_FIELD_STEP_MAP } from './definition'

/** Which field an Arabic message that names none speaks of. */
const ARABIC_BUS_MESSAGE_FIELD_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/نوع الإعلان|نوع الإدراج/, 'dealType'],
  [/العنوان/, 'title'],
  [/الوصف/, 'description'],
  [/صورة|الصور/, 'images'],
  [/فئة الباص|نوع الباص/, 'busType'],
  [/الماركة/, 'make'],
  [/الموديل/, 'model'],
  [/سنة/, 'year'],
  [/المقاعد|السعة/, 'capacity'],
  [/الممشى|كيلومتر/, 'mileage'],
  [/الحالة/, 'condition'],
  [/السعر/, 'price'],
  [/العقد/, 'contractType'],
  [/المحافظة/, 'governorateId'],
  [/الولاية/, 'wilayaId'],
]

export const mapBusBackendErrors = createBackendErrorMapper({
  steps: BUS_FIELD_STEP_MAP,
  fallbacks: BUS_FIELD_ARABIC_FALLBACKS,
  patterns: ARABIC_BUS_MESSAGE_FIELD_PATTERNS,
})
