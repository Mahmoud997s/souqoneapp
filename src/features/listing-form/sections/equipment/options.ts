import { EQUIPMENT_MAKE_OTHER, EQUIPMENT_MAKES } from '../../../../constants/equipmentMakes'
import {
  EQUIPMENT_CARD_CONDITION_LABELS,
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CONDITIONS,
  POPULAR_EQUIPMENT_FEATURES,
  RENTAL_DURATIONS,
} from '../../../../constants/equipment'
import { getDealTypeOptions } from '../../../../constants/options/dealType'
import type { EquipmentType } from '../../../../types/equipment.types'
import type { Choice } from '../../form/types'

const DEAL_EXTRAS: Record<string, Partial<Choice>> = {
  SALE: { icon: 'pricetag-outline', hint: 'بيع المعدة' },
  RENTAL: { icon: 'key-outline', hint: 'يومي أو شهري' },
  WANTED: { icon: 'search-outline', hint: 'تدوّر على معدة' },
}

/** Stands for a missing equipment photo. */
export const EQUIPMENT_ART: number = require('../../../../../assets/images/browse/equipment-excavator.webp')

const CATEGORY_IMAGES: Record<EquipmentType, number> = {
  EXCAVATOR: EQUIPMENT_ART,
  LOADER: require('../../../../../assets/images/browse/equipment-loader.webp'),
  BULLDOZER: require('../../../../../assets/images/browse/equipment-bulldozer.webp'),
  CRANE: require('../../../../../assets/images/browse/equipment-crane.webp'),
  FORKLIFT: require('../../../../../assets/images/browse/equipment-forklift.webp'),
  CONCRETE_MIXER: require('../../../../../assets/images/browse/equipment-concrete-mixer.webp'),
  GENERATOR: require('../../../../../assets/images/browse/equipment-generator.webp'),
  COMPRESSOR: require('../../../../../assets/images/browse/equipment-compressor.webp'),
  SCAFFOLDING: require('../../../../../assets/images/browse/equipment-scaffolding.webp'),
  WELDING_MACHINE: require('../../../../../assets/images/browse/equipment-welding-machine.webp'),
  TRUCK: require('../../../../../assets/images/browse/equipment-truck.webp'),
  DUMP_TRUCK: require('../../../../../assets/images/browse/equipment-dump-truck.webp'),
  WATER_TANKER: require('../../../../../assets/images/browse/equipment-water-tanker.webp'),
  LIGHT_EQUIPMENT: require('../../../../../assets/images/browse/equipment-light.webp'),
  OTHER_EQUIPMENT: require('../../../../../assets/images/browse/equipment-other.webp'),
}

export const DEAL_CHOICES: Choice[] = getDealTypeOptions('equipment').map(({ value, label }) => ({
  value,
  label,
  ...DEAL_EXTRAS[value],
}))
export const CATEGORY_CHOICES: Choice[] = EQUIPMENT_CATEGORIES.map(({ key, label }) => ({
  value: key,
  label,
  image: CATEGORY_IMAGES[key],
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
