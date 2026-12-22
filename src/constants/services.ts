import type { Ionicons } from '@expo/vector-icons'
import contract from './options/options-contract.json'

export interface ServiceTypeOption {
  id: string
  label: string
  icon: keyof typeof Ionicons.glyphMap
  materialIcon?: string
}

export const SERVICE_TYPES: ServiceTypeOption[] = [
  { id: 'MAINTENANCE', label: 'صيانة وميكانيكا', icon: 'build-outline', materialIcon: 'wrench' },
  { id: 'CLEANING', label: 'غسيل وتلميع ونانو', icon: 'sparkles-outline', materialIcon: 'water' },
  { id: 'MODIFICATION', label: 'تعديل وتزويد', icon: 'flame-outline', materialIcon: 'tune' },
  { id: 'INSPECTION', label: 'فحص وبرمجة كمبيوتر', icon: 'scan-outline', materialIcon: 'magnify' },
  { id: 'BODYWORK', label: 'سمكرة ودهان وتعديل صدمات', icon: 'color-palette-outline', materialIcon: 'spray' },
  { id: 'ACCESSORIES_INSTALL', label: 'تركيب شاشات وإكسسوارات', icon: 'hardware-chip-outline', materialIcon: 'car-shift-pattern' },
  { id: 'KEYS_LOCKS', label: 'قص وبرمجة مفاتيح', icon: 'key-outline', materialIcon: 'key' },
  { id: 'TOWING', label: 'سطحات ونقل سيارات', icon: 'car-sport-outline', materialIcon: 'tow-truck' },
  { id: 'OTHER_SERVICE', label: 'خدمات أخرى', icon: 'ellipsis-horizontal-outline', materialIcon: 'dots-horizontal' },
]

export const SERVICE_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  SERVICE_TYPES.map((t) => [t.id, t.label])
)

export interface ServiceTypeGroup {
  title: string
  items: ServiceTypeOption[]
}

const SERVICE_TYPE_BY_ID = new Map<string, ServiceTypeOption>(
  SERVICE_TYPES.map((item) => [item.id, item])
)

const pickServiceTypes = (ids: string[]): ServiceTypeOption[] =>
  ids
    .map((id) => SERVICE_TYPE_BY_ID.get(id))
    .filter((item): item is ServiceTypeOption => Boolean(item))

export const SERVICE_TYPE_GROUPS: ServiceTypeGroup[] = [
  {
    title: 'الصيانة والفحص',
    items: pickServiceTypes(['MAINTENANCE', 'INSPECTION']),
  },
  {
    title: 'الشكل والتجميل',
    items: pickServiceTypes(['CLEANING', 'BODYWORK', 'MODIFICATION']),
  },
  {
    title: 'التركيبات والمفاتيح',
    items: pickServiceTypes(['ACCESSORIES_INSTALL', 'KEYS_LOCKS']),
  },
  {
    title: 'السطحات وأخرى',
    items: pickServiceTypes(['TOWING', 'OTHER_SERVICE']),
  },
]

export const PROVIDER_TYPES = [
  { id: 'WORKSHOP', label: 'ورشة / كراج' },
  { id: 'INDIVIDUAL', label: 'فني مستقل' },
  { id: 'MOBILE', label: 'خدمة متنقلة' },
  { id: 'COMPANY', label: 'مركز خدمة معتمد / شركة' },
]

export const WORKING_DAYS_OPTIONS = [
  'طوال أيام الأسبوع (يومياً)',
  'من السبت إلى الخميس',
  'من الأحد إلى الخميس',
  'أيام العطلات ونهاية الأسبوع فقط',
]

export const WORKING_DAYS_AR: readonly string[] = contract.workingDays

export const COMMON_SPECIALIZATIONS: Record<string, string[]> = Object.fromEntries(
  Object.entries(contract.serviceSpecializations).map(([k, list]) => [k, [...list]]),
)

export type ServiceSpecialization = keyof typeof contract.labels.serviceSpecializations

export const SERVICE_SPECIALIZATION_LABELS: Record<string, string> = {
  ...contract.labels.serviceSpecializations,
}

export function getServiceSpecializationLabel(key: string): string {
  return SERVICE_SPECIALIZATION_LABELS[key] ?? key
}
