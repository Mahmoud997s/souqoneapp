import type { PartFormData } from '../../../../types/partForm.types'
import { sectionMessages } from '../../form/messages'
import type { SectionDefinition } from '../../validateStep'
import { toPartValues } from './values'

export const PART_FIELD_STEP_MAP: Record<string, number> = {
  dealType: 1,
  partCategory: 1,
  condition: 1,
  isOriginal: 1,

  images: 2,

  title: 3,
  description: 3,
  partNumber: 3,
  quantity: 3,
  hasWarranty: 3,
  warrantyDuration: 3,

  compatibleVehicleTypes: 4,
  compatibleMakes: 4,
  compatibleModels: 4,
  yearFrom: 4,
  yearTo: 4,

  price: 5,
  isPriceNegotiable: 5,
  governorateId: 5,
  wilayaId: 5,
  latitude: 5,
  longitude: 5,
  whatsappEnabled: 5,
}

/** Said when nothing more exact is known about what is wrong with a field. */
export const PART_FIELD_ARABIC_FALLBACKS: Record<string, string> = {
  dealType: 'اختر نوع الإعلان',
  partCategory: 'اختر فئة القطعة',
  condition: 'اختر حالة القطعة',
  isOriginal: 'حدد هل القطعة أصلية',
  images: 'يجب إضافة صورة واحدة على الأقل',
  title: 'عنوان الإعلان غير صالح',
  description: 'وصف الإعلان غير صالح',
  partNumber: 'رقم القطعة غير صالح',
  quantity: 'الكمية المحددة غير صالحة',
  hasWarranty: 'قيمة غير صالحة',
  warrantyDuration: 'اختر مدة الضمان',
  compatibleVehicleTypes: 'نوع المركبة غير صالح',
  compatibleMakes: 'الماركات المحددة غير صالحة',
  compatibleModels: 'الموديلات المحددة غير صالحة',
  yearFrom: 'سنة البداية غير صالحة',
  yearTo: 'سنة النهاية ما تسبق سنة البداية',
  price: 'أدخل سعر القطعة',
  isPriceNegotiable: 'قيمة غير صالحة',
  governorateId: 'المحافظة المحددة غير صالحة',
  wilayaId: 'الولاية المحددة غير صالحة',
  latitude: 'إحداثيات الموقع غير صالحة',
  longitude: 'إحداثيات الموقع غير صالحة',
  whatsappEnabled: 'قيمة غير صالحة',
}

export const PART_FORM: SectionDefinition<PartFormData> = {
  section: 'parts',
  steps: PART_FIELD_STEP_MAP,
  messageFor: sectionMessages('parts', { fallbacks: PART_FIELD_ARABIC_FALLBACKS, form: {} }),
  toValues: (form) => ({ ...toPartValues(form), images: form.images ?? [] }),
}
