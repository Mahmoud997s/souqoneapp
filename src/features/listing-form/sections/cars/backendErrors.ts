import { createBackendErrorMapper } from '../../save/backendErrors'
import { CAR_FIELD_ARABIC_FALLBACKS, CAR_FIELD_STEP_MAP } from './definition'

export const mapCarBackendErrors = createBackendErrorMapper({
  steps: CAR_FIELD_STEP_MAP,
  fallbacks: CAR_FIELD_ARABIC_FALLBACKS,
  patterns: [
    [/الماركة|ماركة السيارة/, 'brandId'],
    [/الموديل|موديل السيارة/, 'carModelId'],
    [/الفئة|فئة السيارة/, 'carTrimId'],
    [/الممشى|كيلومتر/, 'mileage'],
    [/الوقود/, 'fuelType'],
    [/ناقل الحركة|القير/, 'transmission'],
    [/الهيكل|شكل السيارة/, 'bodyType'],
    [/اللون/, 'exteriorColor'],
    [/المحرك/, 'engineSize'],
    [/الدفع/, 'driveType'],
    [/الأجر اليومي|السعر اليومي/, 'dailyPrice'],
    [/الأجر الشهري|السعر الشهري/, 'monthlyPrice'],
    [/التأمين/, 'depositAmount'],
  ],
})
