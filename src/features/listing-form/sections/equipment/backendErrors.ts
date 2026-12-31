import { createBackendErrorMapper } from '../../save/backendErrors'
import { EQUIPMENT_FIELD_ARABIC_FALLBACKS, EQUIPMENT_FIELD_STEP_MAP } from './definition'

/** Which field an Arabic message that names none speaks of. */
const ARABIC_EQUIPMENT_MESSAGE_FIELD_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/نوع الإعلان|نوع الإدراج/, 'dealType'],
  [/العنوان/, 'title'],
  [/الوصف/, 'description'],
  [/صورة|الصور/, 'images'],
  [/فئة المعدة|نوع المعدة/, 'equipmentType'],
  [/الشركة|الماركة/, 'make'],
  [/الموديل/, 'model'],
  [/سنة/, 'year'],
  [/حالة المعدة|الحالة/, 'condition'],
  [/الميزانية/, 'budgetMax'],
  [/السعر/, 'price'],
  [/المحافظة/, 'governorateId'],
  [/الولاية/, 'wilayaId'],
]

export const mapEquipmentBackendErrors = createBackendErrorMapper({
  steps: EQUIPMENT_FIELD_STEP_MAP,
  fallbacks: EQUIPMENT_FIELD_ARABIC_FALLBACKS,
  patterns: ARABIC_EQUIPMENT_MESSAGE_FIELD_PATTERNS,
})
