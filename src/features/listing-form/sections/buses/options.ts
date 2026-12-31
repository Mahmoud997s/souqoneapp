import { BUS_CONDITIONS, BUS_CONTRACT_TYPES, BUS_DEAL_TYPES, BUS_FEATURES, BUS_FUEL_TYPES, BUS_TRANSMISSIONS, BUS_TYPES } from '../../../../constants/buses'
import type { Choice, IconName } from '../../form/types'

const choice = ({ id, label }: { id: string; label: string }): Choice => ({ value: id, label })

const DEAL_EXTRAS: Record<string, Partial<Choice>> = {
  SALE: { icon: 'pricetag-outline', hint: 'بيع الباص' },
  RENTAL: { icon: 'key-outline', hint: 'يومي أو شهري' },
}

/** Stands for a missing bus photo. */
export const BUS_ART: number = require('../../../../../assets/images/browse/bus-coaster.webp')

const TYPE_IMAGES: Record<string, Choice['image']> = {
  MINI_BUS: require('../../../../../assets/images/browse/bus-mini.webp'),
  MEDIUM_BUS: require('../../../../../assets/images/browse/bus-medium.webp'),
  LARGE_BUS: require('../../../../../assets/images/browse/bus-large.webp'),
  COASTER: BUS_ART,
  SCHOOL_BUS: require('../../../../../assets/images/browse/bus-school.webp'),
}

const FUEL_ICONS: Record<string, IconName> = {
  DIESEL: 'water',
  PETROL: 'water-outline',
  HYBRID: 'leaf-outline',
  ELECTRIC: 'flash-outline',
}

export const DEAL_CHOICES: Choice[] = BUS_DEAL_TYPES.map((deal) => ({ ...choice(deal), ...DEAL_EXTRAS[deal.id] }))
export const TYPE_CHOICES: Choice[] = BUS_TYPES.map((type) => ({ ...choice(type), image: TYPE_IMAGES[type.id] }))
export const CONDITION_CHOICES: Choice[] = BUS_CONDITIONS.map(choice)
export const TRANSMISSION_CHOICES: Choice[] = BUS_TRANSMISSIONS.map(choice)
export const FUEL_CHOICES: Choice[] = BUS_FUEL_TYPES.map((fuel) => ({ ...choice(fuel), icon: FUEL_ICONS[fuel.id] }))
export const FEATURE_CHOICES: Choice[] = BUS_FEATURES.map(choice)
export const CONTRACT_CHOICES: Choice[] = BUS_CONTRACT_TYPES.map(choice)
