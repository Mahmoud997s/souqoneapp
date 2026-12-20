import { EquipmentType } from '../types/equipment.types'
import { DealType, getDealTypeOptions } from './options/dealType'
import contract from './options/options-contract.json'

export interface EquipmentTypeOption {
  key: EquipmentType
  label: string
  icon: string
}

export interface DealTypeOption {
  key: DealType
  label: string
  desc: string
  icon: string
}

const EQUIPMENT_DEAL_META: Record<DealType, { desc: string; icon: string }> = {
  SALE: {
    desc: 'اعرض معدتك للبيع واستقبل عروض الشراء المباشرة',
    icon: 'tag-outline',
  },
  RENTAL: {
    desc: 'اعرض معدتك للتأجير باليومية أو بالشهر',
    icon: 'calendar-clock',
  },
  WANTED: {
    desc: 'اطلب معدة للشراء أو الاستئجار لمشروعك',
    icon: 'bullhorn-outline',
  },
}

export const EQUIPMENT_DEAL_TYPES: DealTypeOption[] = getDealTypeOptions('equipment').map(
  ({ value, label }) => ({
    key: value,
    label,
    desc: EQUIPMENT_DEAL_META[value].desc,
    icon: EQUIPMENT_DEAL_META[value].icon,
  }),
)

export const EQUIPMENT_CATEGORIES: EquipmentTypeOption[] = [
  { key: 'EXCAVATOR', label: 'حفار', icon: 'excavator' },
  { key: 'LOADER', label: 'لودر / شيول', icon: 'tractor' },
  { key: 'BULLDOZER', label: 'بلدوزر / جرافة', icon: 'bulldozer' },
  { key: 'CRANE', label: 'رافعة / كرين', icon: 'crane' },
  { key: 'FORKLIFT', label: 'رافعة شوكية', icon: 'forklift' },
  { key: 'CONCRETE_MIXER', label: 'خلاطة خرسانة', icon: 'dump-truck' },
  { key: 'GENERATOR', label: 'مولد كهرباء', icon: 'engine' },
  { key: 'COMPRESSOR', label: 'كمبروسر / ضاغط', icon: 'air-filter' },
  { key: 'SCAFFOLDING', label: 'سقالات ومعدات موقع', icon: 'scaffolding' },
  { key: 'WELDING_MACHINE', label: 'ماكينة لحام', icon: 'tools' },
  { key: 'TRUCK', label: 'شاحنة نقل', icon: 'truck' },
  { key: 'DUMP_TRUCK', label: 'شاحنة تفريغ (قلاب)', icon: 'dump-truck' },
  { key: 'WATER_TANKER', label: 'صهريج مياه', icon: 'water-pump' },
  { key: 'LIGHT_EQUIPMENT', label: 'معدات خفيفة', icon: 'wrench' },
  { key: 'OTHER_EQUIPMENT', label: 'معدات أخرى', icon: 'cog' },
]

const EQUIPMENT_FORM_CONDITION_LABELS: Record<string, string> = {
  NEW: 'جديدة تماماً (أصفار)',
  LIKE_NEW: 'بحالة ممتازة (شبه جديدة)',
  USED: 'مستعملة بحالة جيدة',
  GOOD: 'مستعملة وتحتاج صيانة بسيطة',
  FAIR: 'مستعملة بحالة متوسطة',
  POOR: 'للصيانة أو قطع غيار',
}

const contractItemConditionLabels: Record<string, string> = contract.labels.itemCondition

export const EQUIPMENT_CONDITIONS = contract.itemCondition.map((id) => ({
  id,
  label: EQUIPMENT_FORM_CONDITION_LABELS[id] ?? contractItemConditionLabels[id] ?? id,
}))

/**
 * Short (feminine) condition labels for equipment cards and the wizard review step.
 * Each keeps the meaning of its EQUIPMENT_CONDITIONS form option.
 */
export const EQUIPMENT_CARD_CONDITION_LABELS: Record<string, string> = {
  NEW: 'جديدة',
  USED: 'مستعملة',
  LIKE_NEW: 'شبه جديدة',
  REFURBISHED: 'مجددة',
  GOOD: 'تحتاج صيانة بسيطة',
  FAIR: 'حالة متوسطة',
  POOR: 'للصيانة أو قطع غيار',
}

export const RENTAL_DURATIONS = [
  { id: 'DAILY', label: 'يومي' },
  { id: 'WEEKLY', label: 'أسبوعي' },
  { id: 'MONTHLY', label: 'شهري' },
  { id: 'PROJECT_BASED', label: 'حسب مدة المشروع' },
]

export const POPULAR_EQUIPMENT_FEATURES = [
  'كابينة مكيفة',
  'صيانة دورية معتمدة',
  'فحص دوري ساري',
  'رخصة سارية',
  'تشغيل هيدروليكي',
  'كشافات ليلية',
  'إطارات جديدة',
  'كاميرا خلفية',
  'نظام إطفاء ذاتي',
  'توصيل متوفر',
]

export interface EquipmentCategoryGroup {
  title: string
  items: EquipmentTypeOption[]
}

const EQUIPMENT_CATEGORY_BY_KEY = new Map<EquipmentType, EquipmentTypeOption>(
  EQUIPMENT_CATEGORIES.map((item) => [item.key, item])
)

const pickEquipmentCategories = (keys: EquipmentType[]): EquipmentTypeOption[] =>
  keys
    .map((key) => EQUIPMENT_CATEGORY_BY_KEY.get(key))
    .filter((item): item is EquipmentTypeOption => Boolean(item))

export const EQUIPMENT_CATEGORY_GROUPS: EquipmentCategoryGroup[] = [
  {
    title: 'الحفر والتحميل',
    items: pickEquipmentCategories(['EXCAVATOR', 'LOADER', 'BULLDOZER']),
  },
  {
    title: 'الرفع',
    items: pickEquipmentCategories(['CRANE', 'FORKLIFT']),
  },
  {
    title: 'الشاحنات والنقل',
    items: pickEquipmentCategories(['TRUCK', 'DUMP_TRUCK', 'WATER_TANKER']),
  },
  {
    title: 'الخرسانة والطاقة والورش',
    items: pickEquipmentCategories([
      'CONCRETE_MIXER',
      'GENERATOR',
      'COMPRESSOR',
      'WELDING_MACHINE',
    ]),
  },
  {
    title: 'الموقع وأخرى',
    items: pickEquipmentCategories(['SCAFFOLDING', 'LIGHT_EQUIPMENT', 'OTHER_EQUIPMENT']),
  },
]
