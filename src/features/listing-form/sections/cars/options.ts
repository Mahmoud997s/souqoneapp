import { CAR_BODY_IMAGES } from '../../../../constants/carBodyImages'
import {
  BODY_TYPES,
  CANCELLATION_POLICIES,
  CAR_COLORS,
  CAR_DEAL_TYPES,
  CAR_FEATURE_KEYS,
  CONDITION_TYPES,
  DRIVE_TYPES,
  FUEL_TYPES,
  TRANSMISSION_TYPES,
} from '../../../../constants/cars'
import type { Choice, IconName } from '../../form/types'

type Extra = Partial<Pick<Choice, 'hint' | 'icon'>>

const DEAL_EXTRAS: Record<string, Extra> = {
  SALE: { icon: 'pricetag-outline', hint: 'تبيعها مرة وحدة' },
  RENTAL: { icon: 'key-outline', hint: 'يومي أو شهري' },
  WANTED: { icon: 'search-outline', hint: 'تدوّر على سيارة' },
}

const FUEL_ICONS: Record<string, IconName> = {
  PETROL: 'water-outline',
  DIESEL: 'water',
  HYBRID: 'leaf-outline',
  ELECTRIC: 'flash-outline',
}

export const DEAL_CHOICES: Choice[] = CAR_DEAL_TYPES.map((deal) => ({ value: deal.value, label: deal.label, ...DEAL_EXTRAS[deal.value] }))
export const BODY_CHOICES: Choice[] = BODY_TYPES.map((body) => ({
  ...body,
  image: CAR_BODY_IMAGES[body.value as keyof typeof CAR_BODY_IMAGES],
}))
export const FUEL_CHOICES: Choice[] = FUEL_TYPES.map((fuel) => ({ ...fuel, icon: FUEL_ICONS[fuel.value] }))
export const CONDITION_CHOICES: Choice[] = CONDITION_TYPES
export const TRANSMISSION_CHOICES: Choice[] = TRANSMISSION_TYPES
export const DRIVE_CHOICES: Choice[] = DRIVE_TYPES
export const CANCELLATION_CHOICES: Choice[] = CANCELLATION_POLICIES
export const FEATURE_CHOICES: Choice[] = CAR_FEATURE_KEYS.map(({ id, label }) => ({ value: id, label }))

export const ALL_COLOR_CHOICES: Choice[] = CAR_COLORS

/** The colours most cars here have; the rest stand behind "another colour". */
const COMMON_COLORS = [
  'solid_white',
  'solid_black',
  'silver',
  'gray',
  'red',
  'blue',
  'navy_blue',
  'brown',
  'beige',
  'gold',
  'green',
  'orange',
]

export const COMMON_COLOR_CHOICES: Choice[] = COMMON_COLORS.map((value) => CAR_COLORS.find((color) => color.value === value)!)
