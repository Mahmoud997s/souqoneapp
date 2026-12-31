import type { EquipmentFormData } from '../../../../types/equipmentForm.types'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { LISTING_FALLBACKS, placeSteps } from '../../form/listingFields'
import { sectionMessages } from '../../form/messages'
import type { SectionDefinition } from '../../validateStep'
import { toEquipmentValues } from './values'

const { capacity, power, weight } = FORM_CONTRACT.equipment.fields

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
  ...placeSteps(4),
}

/** Said when nothing more exact is known about what is wrong with a field. */
export const EQUIPMENT_FIELD_ARABIC_FALLBACKS: Record<string, string> = {
  ...LISTING_FALLBACKS,
  equipmentType: 'يرجى اختيار فئة المعدة',
  images: 'يجب إضافة صورة واحدة على الأقل للمعدة',
  make: 'يرجى اختيار ماركة المعدة',
  model: 'يرجى إدخال موديل المعدة',
  year: 'سنة الصنع غير صالحة',
  hoursUsed: 'ساعات التشغيل رقم صحيح بدون كسور',
  condition: 'يرجى تحديد حالة المعدة',
  capacity: `السعة يجب ألا تتجاوز ${capacity.maxLength} حرف`,
  power: `القوة يجب ألا تتجاوز ${power.maxLength} حرف`,
  weight: `الوزن يجب ألا يتجاوز ${weight.maxLength} حرف`,
  features: 'الميزات المحددة غير صالحة',
  budgetMin: 'الحد الأدنى للميزانية غير صالح',
  budgetMax: 'الحد الأقصى لازم يكون 1 ر.ع على الأقل وما يقل عن الحد الأدنى',
  quantity: 'العدد المطلوب 1 على الأقل',
  rentalDuration: 'مدة العمل غير صالحة',
  siteDetails: 'تفاصيل الموقع غير صالحة',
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
