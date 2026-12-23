import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '../../../constants/cars'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { labelOrValue } from '../../../utils/cardSpecs'
import { conditionMarks, dealMarks } from './cardMark'
import type { CardContent } from './cardModel'
import { mileageSpec, vehicleBasics, yearSpec } from './vehicleCardContent'

export function carCardContent(item: UnifiedCardItem): CardContent {
  return {
    ...vehicleBasics(item, 'إعلان سيارة'),
    marks: {
      ...dealMarks(item.dealType),
      ...conditionMarks('cars', item.condition),
      DRIVER: item.withDriver ? 'مع سائق' : undefined,
    },
    specs: [
      yearSpec(item),
      mileageSpec(item),
      { icon: 'settings-outline', label: labelOrValue(TRANSMISSION_LABELS, item.transmission) },
      { icon: 'water-outline', label: labelOrValue(FUEL_TYPE_LABELS, item.fuelType) },
    ],
    placeholderIcon: 'car-sport-outline',
    shareName: 'هذه السيارة المعروضة',
  }
}
