import { getDealTypeOptions } from './options/dealType'
import contract from './options/options-contract.json'

export const BUS_DEAL_TYPES = getDealTypeOptions('buses').map(({ value, label }) => ({
  id: value,
  label,
}))

export const BUS_TYPE_LABELS = contract.labels.busType
export const BUS_TYPES = Object.entries(BUS_TYPE_LABELS).map(([id, label]) => ({ id, label }))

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
  { id: 'NEW', label: 'جديد' },
  { id: 'USED', label: 'مستعمل' },
  { id: 'LIKE_NEW', label: 'شبه جديد' },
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
