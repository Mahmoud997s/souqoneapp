import { EQUIPMENT_TYPE_IMAGES } from '../../../../constants/equipmentImages'
import { EQUIPMENT_MAKE_OTHER, EQUIPMENT_MAKES } from '../../../../constants/equipmentMakes'
import {
  EQUIPMENT_CARD_CONDITION_LABELS,
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CONDITIONS,
  POPULAR_EQUIPMENT_FEATURES,
  RENTAL_DURATIONS,
} from '../../../../constants/equipment'
import { getDealTypeOptions } from '../../../../constants/options/dealType'
import type { Choice } from '../../form/types'

const DEAL_EXTRAS: Record<string, Partial<Choice>> = {
  SALE: { icon: 'tag', hint: 'بيع المعدة' },
  RENTAL: { icon: 'key', hint: 'يومي أو شهري' },
  WANTED: { icon: 'search', hint: 'تدوّر على معدة' },
}

/** Stands for a missing equipment photo. */
export const EQUIPMENT_ART = EQUIPMENT_TYPE_IMAGES.EXCAVATOR

export const DEAL_CHOICES: Choice[] = getDealTypeOptions('equipment').map(({ value, label }) => ({
  value,
  label,
  ...DEAL_EXTRAS[value],
}))
export const CATEGORY_CHOICES: Choice[] = EQUIPMENT_CATEGORIES.map(({ key, label }) => ({
  value: key,
  label,
  image: EQUIPMENT_TYPE_IMAGES[key],
}))
export const MAKE_CHOICES: Choice[] = [
  ...EQUIPMENT_MAKES.map(({ key, labelAr }) => ({ value: key, label: labelAr })),
  { value: EQUIPMENT_MAKE_OTHER, label: EQUIPMENT_MAKE_OTHER },
]
export const CONDITION_CHOICES: Choice[] = EQUIPMENT_CONDITIONS.map(({ id, label }) => ({
  value: id,
  label: EQUIPMENT_CARD_CONDITION_LABELS[id] ?? label,
}))
export const FEATURE_CHOICES: Choice[] = POPULAR_EQUIPMENT_FEATURES.map((feature) => ({ value: feature, label: feature }))
export const DURATION_CHOICES: Choice[] = RENTAL_DURATIONS.map(({ id, label }) => ({ value: id, label }))
