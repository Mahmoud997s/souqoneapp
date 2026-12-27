import { getDealTypeOptions } from './options/dealType'

export const BUS_DEAL_TYPES = getDealTypeOptions('buses').map(({ value, label }) => ({
  id: value,
  label,
}))

export const BUS_TYPES = [
  { id: 'MINI_BUS', label: 'ميني باص' },
  { id: 'MEDIUM_BUS', label: 'حافلة متوسطة' },
  { id: 'LARGE_BUS', label: 'حافلة كبيرة' },
  { id: 'COASTER', label: 'كوستر' },
  { id: 'SCHOOL_BUS', label: 'حافلة مدرسية' },
]

export const BUS_FEATURES = [
  { id: 'ac', label: 'تكييف مركزي' },
  { id: 'tv', label: 'شاشة تلفزيون' },
  { id: 'toilet', label: 'دورة مياه' },
  { id: 'fridge', label: 'ثلاجة' },
  { id: 'luggage', label: 'مساحة أمتعة واسعة' },
  { id: 'curtains', label: 'ستائر' },
  { id: 'reclining_seats', label: 'مقاعد قابلة للطي' },
  { id: 'wifi', label: 'واي فاي (WiFi)' },
  { id: 'microphone', label: 'ميكروفون / نظام صوتي' },
  { id: 'usb', label: 'منافذ شحن USB' },
]

export const BUS_CONTRACT_TYPES = [
  { id: 'SCHOOL', label: 'نقل مدرسي / جامعي' },
  { id: 'COMPANY', label: 'نقل موظفين' },
  { id: 'GOVERNMENT', label: 'عقد حكومي' },
  { id: 'TOURISM', label: 'نقل سياحي' },
  { id: 'OTHER_CONTRACT', label: 'عقد آخر' },
]

export const BUS_CONDITIONS = [
  { id: 'USED', label: 'مستعمل' },
  { id: 'NEW', label: 'جديد' },
]

export const BUS_TRANSMISSIONS = [
  { id: 'MANUAL', label: 'عادي / يدوي' },
  { id: 'AUTOMATIC', label: 'أوتوماتيك' },
]

export const BUS_FUEL_TYPES = [
  { id: 'DIESEL', label: 'ديزل' },
  { id: 'PETROL', label: 'بنزين' },
  { id: 'HYBRID', label: 'هايبرد' },
  { id: 'ELECTRIC', label: 'كهربائي' },
]
