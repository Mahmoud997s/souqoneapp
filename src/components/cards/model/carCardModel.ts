import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '../../../constants/cars'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { labelOrValue } from '../../../utils/labelOrValue'
import { conditionMarks, dealMarks } from './cardMark'
import type { CardContent } from './cardModel'
import { mileageSpec, rentalDriverSpec, vehicleBasics, yearSpec } from './vehicleCardContent'

const WITH_DRIVER = 'مع سائق'

export function carCardContent(item: UnifiedCardItem): CardContent {
  return {
    ...vehicleBasics(item, 'إعلان سيارة'),
    marks: {
      ...dealMarks(item.dealType),
      ...conditionMarks('cars', item.condition),
      DRIVER: item.withDriver ? WITH_DRIVER : undefined,
    },
    specs: [
      yearSpec(item),
      mileageSpec(item),
      rentalDriverSpec(item, WITH_DRIVER),
      { icon: 'settings-outline', label: labelOrValue(TRANSMISSION_LABELS, item.transmission) },
      { icon: 'water-outline', label: labelOrValue(FUEL_TYPE_LABELS, item.fuelType) },
    ],
    placeholderIcon: 'car-sport-outline',
    shareName: 'هذه السيارة المعروضة',
  }
}
