import { getDealTypeOptions } from '../../../../constants/options/dealType'
import {
  PART_CATEGORIES,
  PART_CONDITIONS,
  PART_ORIGINALITY_OPTIONS,
  QUANTITY_OPTIONS,
  VEHICLE_TYPE_LABELS,
  WARRANTY_DURATION_OPTIONS,
} from '../../../../constants/parts'
import type { Choice, IconName } from '../../form/types'

const DEAL_EXTRAS: Record<string, Partial<Choice>> = {
  SALE: { icon: 'pricetag-outline', hint: 'تبيع قطعة' },
  WANTED: { icon: 'search-outline', hint: 'تدوّر على قطعة' },
}

const VEHICLE_ICONS: Record<string, IconName> = {
  CAR: 'car-outline',
  BUS: 'bus-outline',
  EQUIPMENT: 'construct-outline',
}

/** Stands for a missing part photo. */
export const PART_ART: number = require('../../../../../assets/images/browse/equipment-other.webp')

export const DEAL_CHOICES: Choice[] = getDealTypeOptions('parts').map(({ value, label }) => ({
  value,
  label,
  ...DEAL_EXTRAS[value],
}))
export const CATEGORY_CHOICES: Choice[] = PART_CATEGORIES.map(({ id, label, ionicon }) => ({ value: id, label, icon: ionicon }))
export const CONDITION_CHOICES: Choice[] = PART_CONDITIONS.map(({ id, label }) => ({ value: id, label }))
export const ORIGIN_CHOICES: Choice[] = PART_ORIGINALITY_OPTIONS.map(({ value, label }) => ({ value: String(value), label }))
export const QUANTITY_CHOICES: Choice[] = QUANTITY_OPTIONS.map(({ id, label }) => ({ value: id, label }))
export const WARRANTY_CHOICES: Choice[] = WARRANTY_DURATION_OPTIONS.map(({ id, label }) => ({ value: id, label }))
export const VEHICLE_CHOICES: Choice[] = Object.entries(VEHICLE_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
  icon: VEHICLE_ICONS[value],
}))
