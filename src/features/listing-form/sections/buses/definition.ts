import type { BusFormData } from '../../../../types/busForm.types'
import { sectionMessages } from '../../form/messages'
import type { SectionDefinition } from '../../validateStep'
import { toBusValues } from './values'

export const BUS_FIELD_STEP_MAP: Record<string, number> = {
  dealType: 1,
  hasContract: 1,
  busType: 1,

  images: 2,

  title: 3,
  description: 3,
  manufacturerId: 3,
  modelId: 3,
  make: 3,
  model: 3,
  year: 3,
  capacity: 3,
  mileage: 3,
  condition: 3,
  transmission: 3,
  fuelType: 3,
  features: 3,
  plateNumber: 3,

  price: 4,
  isPriceNegotiable: 4,
  dailyPrice: 4,
  monthlyPrice: 4,
  withDriver: 4,
  contractType: 4,
  contractClient: 4,
  contractMonthly: 4,
  contractDuration: 4,
  contractExpiry: 4,

  governorateId: 5,
  wilayaId: 5,
  latitude: 5,
  longitude: 5,
  whatsappEnabled: 5,
}

/** Said when nothing more exact is known about what is wrong with a field. */
export const BUS_FIELD_ARABIC_FALLBACKS: Record<string, string> = {
  dealType: 'يرجى اختيار نوع الإعلان',
  busType: 'يرجى اختيار فئة الباص',
  title: 'عنوان الإعلان غير صالح',
  description: 'وصف الإعلان غير صالح',
  images: 'يجب إضافة صورة واحدة صالحة على الأقل',
  make: 'يرجى اختيار ماركة الباص',
  model: 'يرجى إدخال موديل الباص',
  manufacturerId: 'ماركة الباص المحددة غير صالحة',
  modelId: 'موديل الباص المحدد غير صالح',
  year: 'سنة الصنع غير صالحة',
  capacity: 'عدد المقاعد غير صالح',
  mileage: 'الممشى المدخل غير صالح',
  condition: 'حالة الباص غير صالحة',
  transmission: 'ناقل الحركة غير صالح',
  fuelType: 'نوع الوقود غير صالح',
  features: 'التجهيزات المحددة غير صالحة',
  plateNumber: 'رقم اللوحة غير صالح',
  price: 'السعر المدخل غير صالح',
  dailyPrice: 'الأجر اليومي غير صالح',
  monthlyPrice: 'الأجر الشهري غير صالح',
  contractType: 'نوع العقد غير صالح',
  contractClient: 'الجهة المتعاقد معها غير صالحة',
  contractMonthly: 'الدخل الشهري غير صالح',
  contractDuration: 'المدة المتبقية غير صالحة',
  contractExpiry: 'تاريخ انتهاء العقد غير صالح',
  governorateId: 'المحافظة المحددة غير صالحة',
  wilayaId: 'الولاية المحددة غير صالحة',
  latitude: 'إحداثيات الموقع غير صالحة',
  longitude: 'إحداثيات الموقع غير صالحة',
  whatsappEnabled: 'خيار الواتساب غير صالح',
}

export const BUS_FORM: SectionDefinition<BusFormData> = {
  section: 'buses',
  steps: BUS_FIELD_STEP_MAP,
  messageFor: sectionMessages('buses', {
    fallbacks: BUS_FIELD_ARABIC_FALLBACKS,
    form: {
      busType: 'الرجاء اختيار فئة الباص',
      make: 'الرجاء اختيار الماركة',
      model: 'الرجاء إدخال الموديل',
      capacity: 'الرجاء إدخال عدد المقاعد',
      mileage: 'الرجاء إدخال الممشى',
      condition: 'الرجاء اختيار حالة الباص',
      price: 'الرجاء إدخال السعر',
      dailyPrice: { REQUIRED: 'الرجاء إدخال الإيجار اليومي أو الشهري', other: BUS_FIELD_ARABIC_FALLBACKS.dailyPrice },
      contractType: 'الرجاء اختيار نوع العقد',
      contractClient: 'الرجاء إدخال الجهة',
      contractMonthly: 'الرجاء إدخال قيمة أكبر من صفر',
      contractDuration: 'الرجاء إدخال المدة المتبقية',
    },
  }),
  toValues: (form) => ({ ...toBusValues(form), images: form.images ?? [] }),
}
