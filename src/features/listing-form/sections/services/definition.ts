import type { ServiceFormData } from '../../../../types/serviceForm.types'
import { LISTING_FALLBACKS, placeSteps } from '../../form/listingFields'
import { sectionMessages } from '../../form/messages'
import type { SectionDefinition } from '../../validateStep'
import { toServiceValues } from './values'

export const SERVICE_FIELD_STEP_MAP: Record<string, number> = {
  serviceType: 1,
  providerType: 1,
  providerName: 1,

  images: 2,

  title: 3,
  description: 3,
  specializations: 3,
  isHomeService: 3,

  workingDays: 4,
  workingHoursOpen: 4,
  workingHoursClose: 4,

  priceFrom: 5,
  priceTo: 5,
  currency: 5,
  address: 5,
  website: 5,
  ...placeSteps(5),
}

/** Said when nothing more exact is known about what is wrong with a field. */
export const SERVICE_FIELD_ARABIC_FALLBACKS: Record<string, string> = {
  ...LISTING_FALLBACKS,
  serviceType: 'اختر نوع الخدمة',
  providerType: 'اختر صفة مقدم الخدمة',
  providerName: 'اسم مقدم الخدمة لازم يكون 3 أحرف على الأقل',
  images: 'يجب إضافة صورة واحدة على الأقل',
  specializations: 'التخصصات المختارة غير صالحة',
  isHomeService: 'قيمة غير صالحة',
  workingDays: 'أيام العمل المحددة غير صالحة',
  workingHoursOpen: 'وقت البدء غير صالح',
  workingHoursClose: 'وقت الانتهاء غير صالح',
  priceFrom: 'أدخل سعر الخدمة',
  priceTo: 'السعر الأعلى ما يقل عن «يبدأ من»',
  currency: 'العملة المحددة غير صالحة',
  address: 'العنوان التفصيلي غير صالح',
  website: 'الرابط غير صالح',
}

export const SERVICE_FORM: SectionDefinition<ServiceFormData> = {
  section: 'services',
  steps: SERVICE_FIELD_STEP_MAP,
  messageFor: sectionMessages('services', { fallbacks: SERVICE_FIELD_ARABIC_FALLBACKS, form: {} }),
  toValues: (form) => ({ ...toServiceValues(form), images: form.images ?? [] }),
}
