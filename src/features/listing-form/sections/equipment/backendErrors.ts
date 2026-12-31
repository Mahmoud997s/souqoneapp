import { createBackendErrorMapper } from '../../save/backendErrors'
import { EQUIPMENT_FIELD_ARABIC_FALLBACKS, EQUIPMENT_FIELD_STEP_MAP } from './definition'

export const mapEquipmentBackendErrors = createBackendErrorMapper({
  steps: EQUIPMENT_FIELD_STEP_MAP,
  fallbacks: EQUIPMENT_FIELD_ARABIC_FALLBACKS,
  patterns: [
    [/فئة المعدة|نوع المعدة/, 'equipmentType'],
    [/الشركة|الماركة/, 'make'],
    [/الموديل/, 'model'],
    [/الميزانية/, 'budgetMax'],
  ],
})
