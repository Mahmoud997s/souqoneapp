import { createBackendErrorMapper } from '../../save/backendErrors'
import { SERVICE_FIELD_ARABIC_FALLBACKS, SERVICE_FIELD_STEP_MAP } from './definition'

/** A server's 400 answer, under the service's fields. */
export const mapServiceBackendErrors = createBackendErrorMapper({
  steps: SERVICE_FIELD_STEP_MAP,
  fallbacks: SERVICE_FIELD_ARABIC_FALLBACKS,
  patterns: [
    [/السعر الأعلى/, 'priceTo'],
    [/السعر الأدنى|سعر الخدمة/, 'priceFrom'],
    [/نوع الخدمة/, 'serviceType'],
    [/صفة مقدم/, 'providerType'],
    [/اسم المزود|اسم مقدم|مقدم الخدمة/, 'providerName'],
    [/التخصص/, 'specializations'],
    [/يوم العمل|أيام العمل/, 'workingDays'],
    [/وقت الفتح/, 'workingHoursOpen'],
    [/وقت الإغلاق/, 'workingHoursClose'],
  ],
})
