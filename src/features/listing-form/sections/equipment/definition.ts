import type { EquipmentFormData } from '../../../../types/equipmentForm.types'
import { sectionMessages } from '../../form/messages'
import type { SectionDefinition } from '../../validateStep'
import { toEquipmentValues } from './values'

export const EQUIPMENT_FIELD_STEP_MAP: Record<string, number> = {
  dealType: 1,
  equipmentType: 1,
  title: 1,
  description: 1,

  images: 2,

  make: 3,
  model: 3,
  year: 3,
  hoursUsed: 3,
  condition: 3,
  capacity: 3,
  power: 3,
  weight: 3,
  features: 3,

  price: 4,
  isPriceNegotiable: 4,
  dailyPrice: 4,
  monthlyPrice: 4,
  withOperator: 4,
  deliveryAvailable: 4,
  budgetMin: 4,
  budgetMax: 4,
  quantity: 4,
  rentalDuration: 4,
  siteDetails: 4,
  governorateId: 4,
  wilayaId: 4,
  latitude: 4,
  longitude: 4,
  whatsappEnabled: 4,
}

/** Said when nothing more exact is known about what is wrong with a field. */
export const EQUIPMENT_FIELD_ARABIC_FALLBACKS: Record<string, string> = {
  dealType: 'يرجى اختيار نوع الإعلان',
  equipmentType: 'يرجى اختيار فئة المعدة',
  title: 'عنوان الإعلان غير صالح',
  description: 'وصف الإعلان غير صالح',
  images: 'يجب إضافة صورة واحدة على الأقل للمعدة',
  make: 'يرجى اختيار ماركة المعدة',
  model: 'يرجى إدخال موديل المعدة',
  year: 'سنة الصنع غير صالحة',
  hoursUsed: 'ساعات التشغيل رقم صحيح بدون كسور',
  condition: 'يرجى تحديد حالة المعدة',
  capacity: 'السعة يجب ألا تتجاوز 50 حرف',
  power: 'القوة يجب ألا تتجاوز 50 حرف',
  weight: 'الوزن يجب ألا يتجاوز 50 حرف',
  features: 'الميزات المحددة غير صالحة',
  price: 'السعر المدخل غير صالح',
  dailyPrice: 'الأجر اليومي غير صالح',
  monthlyPrice: 'الأجر الشهري غير صالح',
  budgetMin: 'الحد الأدنى للميزانية غير صالح',
  budgetMax: 'الحد الأقصى لازم يكون 1 ر.ع على الأقل وما يقل عن الحد الأدنى',
  quantity: 'العدد المطلوب 1 على الأقل',
  rentalDuration: 'مدة العمل غير صالحة',
  siteDetails: 'تفاصيل الموقع غير صالحة',
  governorateId: 'المحافظة المحددة غير صالحة',
  wilayaId: 'الولاية المحددة غير صالحة',
  latitude: 'إحداثيات الموقع غير صالحة',
  longitude: 'إحداثيات الموقع غير صالحة',
}

export const EQUIPMENT_FORM: SectionDefinition<EquipmentFormData> = {
  section: 'equipment',
  steps: EQUIPMENT_FIELD_STEP_MAP,
  messageFor: sectionMessages('equipment', {
    fallbacks: EQUIPMENT_FIELD_ARABIC_FALLBACKS,
    form: {
      make: 'يرجى اختيار ماركة المعدة (حرفين على الأقل)',
      model: 'يرجى إدخال موديل المعدة (حرفين على الأقل)',
      price: 'سعر البيع مطلوب (1 ر.ع على الأقل)',
      dailyPrice: { REQUIRED: 'أدخل الأجر اليومي أو الشهري', other: EQUIPMENT_FIELD_ARABIC_FALLBACKS.dailyPrice },
      budgetMax: { REQUIRED: 'أدخل الحد الأقصى للميزانية', other: EQUIPMENT_FIELD_ARABIC_FALLBACKS.budgetMax },
    },
  }),
  toValues: (form) => ({ ...toEquipmentValues(form), images: form.images ?? [] }),
}
