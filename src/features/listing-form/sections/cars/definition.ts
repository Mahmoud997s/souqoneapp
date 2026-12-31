import type { CarFormData } from '../../../../types/carForm.types'
import { toCarValues } from '../../../../utils/cars/carWizardSubmitHelpers'
import { LISTING_FALLBACKS, placeSteps } from '../../form/listingFields'
import { sectionMessages } from '../../form/messages'
import type { SectionDefinition } from '../../validateStep'

export const CAR_FIELD_STEP_MAP: Record<string, number> = {
  // Step 1: Type, Title, Description
  dealType: 1,
  title: 1,
  description: 1,

  // Step 2: Images
  images: 2,

  // Step 3: Technical Specifications
  brandId: 3,
  carModelId: 3,
  modelId: 3,
  carTrimId: 3,
  trimId: 3,
  year: 3,
  condition: 3,
  mileage: 3,
  fuelType: 3,
  transmission: 3,
  bodyType: 3,
  exteriorColor: 3,
  interior: 3,
  engineSize: 3,
  horsepower: 3,
  doors: 3,
  seats: 3,
  driveType: 3,
  features: 3,

  // Step 4: Pricing & Location & Rental Details
  price: 4,
  currency: 4,
  isPriceNegotiable: 4,
  dailyPrice: 4,
  monthlyPrice: 4,
  withDriver: 4,
  depositAmount: 4,
  minRentalDays: 4,
  kmLimitPerDay: 4,
  cancellationPolicy: 4,
  deliveryAvailable: 4,
  insuranceIncluded: 4,
  ...placeSteps(4),
}

/** Said when nothing more exact is known about what is wrong with a field. */
export const CAR_FIELD_ARABIC_FALLBACKS: Record<string, string> = {
  ...LISTING_FALLBACKS,
  images: 'يجب إضافة صورة واحدة صالحة على الأقل',
  brandId: 'يرجى اختيار ماركة السيارة',
  carModelId: 'يرجى اختيار موديل السيارة',
  modelId: 'يرجى اختيار موديل السيارة',
  carTrimId: 'فئة السيارة المحددة غير صالحة',
  trimId: 'فئة السيارة المحددة غير صالحة',
  year: 'سنة الصنع غير صالحة',
  condition: 'حالة السيارة غير صالحة',
  mileage: 'الممشى المدخل غير صالح',
  fuelType: 'نوع الوقود غير صالح',
  transmission: 'ناقل الحركة غير صالح',
  bodyType: 'شكل هيكل السيارة غير صالح',
  exteriorColor: 'اللون الخارجي غير صالح',
  interior: 'الفرش الداخلي غير صالح',
  engineSize: 'سعة المحرك غير صالحة',
  horsepower: 'القوة الحصانية غير صالحة',
  doors: 'عدد الأبواب غير صالح',
  seats: 'عدد المقاعد غير صالح',
  driveType: 'نظام الدفع غير صالح',
  features: 'المواصفات المحددة غير صالحة',
  currency: 'العملة المحددة غير صالحة',
  depositAmount: 'مبلغ التأمين غير صالح',
  minRentalDays: 'أقل مدة للإيجار غير صالحة',
  kmLimitPerDay: 'الحد اليومي للمسافة غير صالح',
  cancellationPolicy: 'سياسة الإلغاء غير صالحة',
}

const messageFor = sectionMessages('cars', {
  fallbacks: CAR_FIELD_ARABIC_FALLBACKS,
  form: {
    dealType: 'يرجى اختيار نوع الإعلان (بيع / إيجار / مطلوب)',
    brandId: 'يرجى اختيار ماركة السيارة',
    carModelId: 'يرجى اختيار موديل السيارة',
    condition: 'يرجى تحديد حالة السيارة',
    mileage: 'يرجى إدخال الممشى كأرقام صحيحة',
    fuelType: 'يرجى اختيار نوع الوقود',
    bodyType: 'يرجى اختيار شكل السيارة',
    driveType: 'يرجى اختيار نظام الدفع',
    transmission: 'يرجى اختيار ناقل الحركة',
    exteriorColor: 'يرجى اختيار اللون الخارجي',
    // A wanted ad asks for a budget (REQUIRED); a sale asks for a price above zero.
    price: {
      REQUIRED: 'يجب إدخال الميزانية المقترحة أو تحديد خيار "قابل للتفاوض"',
      other: 'سعر البيع مطلوب ويجب أن يكون أكبر من صفر',
    },
    dailyPrice: {
      REQUIRED: 'يجب إدخال الأجر اليومي أو الشهري على الأقل',
      other: CAR_FIELD_ARABIC_FALLBACKS.dailyPrice,
    },
  },
})

export const CAR_FORM: SectionDefinition<CarFormData> = {
  section: 'cars',
  steps: CAR_FIELD_STEP_MAP,
  messageFor,
  toValues: (form) => ({
    ...toCarValues(form),
    images: form.images ?? [],
  }),
}
