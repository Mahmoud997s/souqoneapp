import { createBackendErrorMapper } from '../../save/backendErrors'
import { CAR_FIELD_ARABIC_FALLBACKS, CAR_FIELD_STEP_MAP } from './definition'

const ARABIC_CAR_MESSAGE_FIELD_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/نوع الإعلان|نوع الإدراج/, 'dealType'],
  [/العنوان/, 'title'],
  [/الوصف/, 'description'],
  [/صورة|الصور/, 'images'],
  [/الماركة|ماركة السيارة/, 'brandId'],
  [/الموديل|موديل السيارة/, 'carModelId'],
  [/الفئة|فئة السيارة/, 'carTrimId'],
  [/سنة الصنع|سنة/, 'year'],
  [/حالة السيارة|الحالة/, 'condition'],
  [/الممشى|كيلومتر/, 'mileage'],
  [/نوع الوقود|الوقود/, 'fuelType'],
  [/ناقل الحركة|القير/, 'transmission'],
  [/الهيكل|شكل السيارة/, 'bodyType'],
  [/اللون الخارجي|اللون/, 'exteriorColor'],
  [/المحرك|سعة المحرك/, 'engineSize'],
  [/نظام الدفع|الدفع/, 'driveType'],
  [/السعر الإجمالي|سعر البيع|السعر/, 'price'],
  [/الأجر اليومي|السعر اليومي/, 'dailyPrice'],
  [/الأجر الشهري|السعر الشهري/, 'monthlyPrice'],
  [/التأمين|مبلغ التأمين/, 'depositAmount'],
  [/المحافظة/, 'governorateId'],
  [/الولاية/, 'wilayaId'],
]

export const mapCarBackendErrors = createBackendErrorMapper({
  steps: CAR_FIELD_STEP_MAP,
  fallbacks: CAR_FIELD_ARABIC_FALLBACKS,
  patterns: ARABIC_CAR_MESSAGE_FIELD_PATTERNS,
})
