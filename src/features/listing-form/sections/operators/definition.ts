import type { OperatorFormData, OperatorPhoto } from '../../../../types/operatorForm.types'
import { sectionMessages } from '../../form/messages'
import type { SectionDefinition } from '../../validateStep'
import { toOperatorValues } from './values'

export const OPERATOR_FIELD_STEP_MAP: Record<string, number> = {
  profileImageUrl: 1,
  operatorType: 1,
  title: 1,
  experienceYears: 1,
  description: 1,

  equipmentTypes: 2,
  certifications: 2,
  specializations: 2,

  dailyRate: 3,
  hourlyRate: 3,
  isPriceNegotiable: 3,
  governorateId: 3,
  wilayaId: 3,
  latitude: 3,
  longitude: 3,
  whatsappEnabled: 3,
}

/** Said when nothing more exact is known about what is wrong with a field. */
export const OPERATOR_FIELD_ARABIC_FALLBACKS: Record<string, string> = {
  profileImageUrl: 'تعذر حفظ الصورة الشخصية، اختر صورة ثانية',
  operatorType: 'اختر دورك',
  title: 'المسمى المهني غير صالح',
  experienceYears: 'سنوات الخبرة رقم صحيح من صفر',
  description: 'النبذة غير صالحة',
  equipmentTypes: 'اختر معدة واحدة على الأقل',
  certifications: 'أضف رخصة أو شهادة واحدة على الأقل',
  specializations: 'التخصصات غير صالحة',
  dailyRate: 'الأجر اليومي لازم يكون 1 ر.ع على الأقل',
  hourlyRate: 'أجر الساعة لازم يكون 1 ر.ع على الأقل',
  isPriceNegotiable: 'قيمة غير صالحة',
  governorateId: 'المحافظة المحددة غير صالحة',
  wilayaId: 'الولاية المحددة غير صالحة',
  latitude: 'إحداثيات الموقع غير صالحة',
  longitude: 'إحداثيات الموقع غير صالحة',
  whatsappEnabled: 'قيمة غير صالحة',
}

const rateMessage = (fallback: string) => ({ REQUIRED: 'أدخل الأجر اليومي أو بالساعة', other: fallback })

export const OPERATOR_FORM: SectionDefinition<OperatorFormData> = {
  section: 'operators',
  steps: OPERATOR_FIELD_STEP_MAP,
  messageFor: sectionMessages('operators', {
    fallbacks: OPERATOR_FIELD_ARABIC_FALLBACKS,
    form: {
      experienceYears: { REQUIRED: 'أدخل سنوات الخبرة', other: OPERATOR_FIELD_ARABIC_FALLBACKS.experienceYears },
      dailyRate: rateMessage(OPERATOR_FIELD_ARABIC_FALLBACKS.dailyRate),
      hourlyRate: rateMessage(OPERATOR_FIELD_ARABIC_FALLBACKS.hourlyRate),
    },
  }),
  photoStep: (photo) =>
    OPERATOR_FIELD_STEP_MAP[(photo as OperatorPhoto).isPortrait ? 'profileImageUrl' : 'certifications'],
  toValues: (form) => toOperatorValues(form),
}
