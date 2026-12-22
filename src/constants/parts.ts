import contract from './options/options-contract.json'
import { DEAL_TYPE_LABELS } from './options/dealType'
import type { Ionicons } from '@expo/vector-icons'
import type { PartsSortField, PartsSortOrder } from '../types/contracts/partsQuery'

export interface PartCategoryOption {
  id: string
  label: string
  icon?: string
  ionicon: keyof typeof Ionicons.glyphMap
}

export const PART_CATEGORIES: PartCategoryOption[] = [
  { id: 'ENGINE', label: 'محرك وملحقاته', icon: 'engine', ionicon: 'hardware-chip-outline' },
  { id: 'BODY', label: 'الهيكل والبودي', icon: 'car-side', ionicon: 'car-outline' },
  { id: 'ELECTRICAL', label: 'كهرباء وإلكترونيات', icon: 'car-electric', ionicon: 'flash-outline' },
  { id: 'SUSPENSION', label: 'مساعدات ونظام تعليق', icon: 'car-esp', ionicon: 'git-commit-outline' },
  { id: 'BRAKES', label: 'فرامل ومكابح', icon: 'car-brake-alert', ionicon: 'disc-outline' },
  { id: 'INTERIOR', label: 'مقصورة وداخلية', icon: 'car-seat', ionicon: 'car-sport-outline' },
  { id: 'TIRES', label: 'إطارات وجنوط', icon: 'tire', ionicon: 'ellipse-outline' },
  { id: 'BATTERIES', label: 'بطاريات', icon: 'car-battery', ionicon: 'battery-charging-outline' },
  { id: 'OILS', label: 'زيوت وفلاتر', icon: 'oil', ionicon: 'water-outline' },
  { id: 'ACCESSORIES', label: 'إكسسوارات وزينة', icon: 'car-cog', ionicon: 'sparkles-outline' },
  { id: 'OTHER', label: 'أخرى', icon: 'dots-horizontal', ionicon: 'ellipsis-horizontal-outline' },
]

/** Part condition code -> Arabic label, shared by PartCard and mapPartToCard. */
export const PART_CONDITION_LABELS: Record<string, string> = {
  NEW: 'جديد',
  LIKE_NEW: 'شبه جديد',
  USED: 'مستعمل',
  REFURBISHED: 'مجدد',
  GOOD: 'جيد',
  FAIR: 'مقبول',
}

export const PART_CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  PART_CATEGORIES.map((c) => [c.id, c.label])
)

export interface PartCategoryGroup {
  title: string
  items: PartCategoryOption[]
}

const PART_CATEGORY_BY_ID = new Map<string, PartCategoryOption>(
  PART_CATEGORIES.map((item) => [item.id, item])
)

const pickPartCategories = (ids: string[]): PartCategoryOption[] =>
  ids
    .map((id) => PART_CATEGORY_BY_ID.get(id))
    .filter((item): item is PartCategoryOption => Boolean(item))

export const PART_CATEGORY_GROUPS: PartCategoryGroup[] = [
  {
    title: 'الميكانيكا',
    items: pickPartCategories(['ENGINE', 'SUSPENSION', 'BRAKES']),
  },
  {
    title: 'الكهرباء والطاقة',
    items: pickPartCategories(['ELECTRICAL', 'BATTERIES']),
  },
  {
    title: 'الهيكل والداخل',
    items: pickPartCategories(['BODY', 'INTERIOR']),
  },
  {
    title: 'الاستهلاكيات',
    items: pickPartCategories(['TIRES', 'OILS']),
  },
  {
    title: 'إكسسوارات وأخرى',
    items: pickPartCategories(['ACCESSORIES', 'OTHER']),
  },
]

export const PART_CONDITIONS = [
  { id: 'NEW', label: 'جديد' },
  { id: 'USED', label: 'مستعمل' },
  { id: 'REFURBISHED', label: 'مجدد / فحص' },
]

export const PART_ORIGINALITY_OPTIONS = [
  { value: true, label: 'أصلي وكالة' },
  { value: false, label: 'تجاري / بديل' },
]

export const POPULAR_PART_MAKES = [
  { id: 'all', label: 'متوافق مع الجميع' },
  { id: 'toyota', label: 'تويوتا' },
  { id: 'nissan', label: 'نيسان' },
  { id: 'lexus', label: 'لكزس' },
  { id: 'hyundai', label: 'هيونداي' },
  { id: 'kia', label: 'كيا' },
  { id: 'honda', label: 'هوندا' },
  { id: 'ford', label: 'فورد' },
  { id: 'chevrolet', label: 'شفروليه' },
  { id: 'gmc', label: 'جي إم سي' },
  { id: 'mercedes', label: 'مرسيدس' },
  { id: 'bmw', label: 'بي إم دبليو' },
  { id: 'audi', label: 'أودي' },
  { id: 'land_rover', label: 'لاند روفر' },
  { id: 'mitsubishi', label: 'ميتسوبيشي' },
  { id: 'mazda', label: 'مازدا' },
  { id: 'jeep', label: 'جيب' },
  { id: 'dodge', label: 'دودج' },
  { id: 'suzuki', label: 'سوزوكي' },
  { id: 'changan', label: 'شانجان' },
  { id: 'geely', label: 'جيلي' },
  { id: 'mg', label: 'إم جي' },
  { id: 'isuzu', label: 'إيسوزو' },
];

export const PARTS_PRICE_RANGES = [
  { id: 'p1', label: 'أقل من 20 ر.ع', min: 0, max: 20 },
  { id: 'p2', label: '20 - 50 ر.ع', min: 20, max: 50 },
  { id: 'p3', label: '50 - 100 ر.ع', min: 50, max: 100 },
  { id: 'p4', label: '100 - 250 ر.ع', min: 100, max: 250 },
  { id: 'p5', label: '250 - 500 ر.ع', min: 250, max: 500 },
  { id: 'p6', label: 'أكثر من 500 ر.ع', min: 500, max: null },
];

export const PARTS_SORT_OPTIONS: Array<{
  id: string;
  label: string;
  sortBy: PartsSortField;
  sortOrder: PartsSortOrder;
}> = [
  { id: 'createdAt_desc', label: 'الأحدث أولاً', sortBy: 'createdAt', sortOrder: 'DESC' },
  { id: 'price_asc', label: 'الأقل سعراً', sortBy: 'price', sortOrder: 'ASC' },
  { id: 'price_desc', label: 'الأعلى سعراً', sortBy: 'price', sortOrder: 'DESC' },
];

export const PARTS_LISTING_TABS = [
  { id: 'ALL', label: 'الكل' },
  { id: 'ORIGINAL', label: 'أصلي وكالة' },
  { id: 'AFTERMARKET', label: 'تجاري معتمد' },
  { id: 'WANTED', label: DEAL_TYPE_LABELS.WANTED },
] as const;

export type PartsListingTab = (typeof PARTS_LISTING_TABS)[number]['id'];


const partQuantityLabels: Record<string, string> = contract.labels.partQuantity
const warrantyDurationLabels: Record<string, string> = contract.labels.warrantyDuration
const compatibleVehicleTypeLabels: Record<string, string> = contract.labels.compatibleVehicleTypes

export const QUANTITY_OPTIONS = contract.partQuantity.map((id) => ({
  id,
  label: partQuantityLabels[id] ?? id,
}))

export const WARRANTY_DURATION_OPTIONS = contract.warrantyDuration.map((id) => ({
  id,
  label: warrantyDurationLabels[id] ?? id,
}))

export const WARRANTY_DURATION_LABELS: Record<string, string> = warrantyDurationLabels

export const QUANTITY_LABELS: Record<string, string> = partQuantityLabels

export const VEHICLE_TYPE_LABELS: Record<string, string> = compatibleVehicleTypeLabels

export const PART_WARRANTY_OPTIONS = [
  { value: true, label: 'يوجد ضمان' },
  { value: false, label: 'بدون ضمان' },
]

export const VEHICLE_TYPE_FILTER_OPTIONS = contract.compatibleVehicleTypes.map((id) => ({
  id,
  label: compatibleVehicleTypeLabels[id] ?? id,
}))

