import { createBackendErrorMapper } from '../../save/backendErrors'
import { BUS_FIELD_ARABIC_FALLBACKS, BUS_FIELD_STEP_MAP } from './definition'

export const mapBusBackendErrors = createBackendErrorMapper({
  steps: BUS_FIELD_STEP_MAP,
  fallbacks: BUS_FIELD_ARABIC_FALLBACKS,
  patterns: [
    [/فئة الباص|نوع الباص/, 'busType'],
    [/الماركة/, 'make'],
    [/الموديل/, 'model'],
    [/المقاعد|السعة/, 'capacity'],
    [/الممشى|كيلومتر/, 'mileage'],
    [/العقد/, 'contractType'],
  ],
})
