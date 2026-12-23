import { TRANSMISSION_LABELS } from '../../../constants/cars'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { labelOrValue } from '../../../utils/labelOrValue'
import { conditionMarks, dealMarks } from './cardMark'
import type { CardContent } from './cardModel'
import { mileageSpec, rentalDriverSpec, vehicleBasics, yearSpec } from './vehicleCardContent'

const WITH_DRIVER = 'مع سائق'

export function busCardContent(item: UnifiedCardItem): CardContent {
  return {
    ...vehicleBasics(item, 'إعلان حافلة'),
    marks: {
      ...dealMarks(item.dealType),
      ...conditionMarks('buses', item.condition),
      CONTRACT: item.hasContract ? 'بيع بعقد' : undefined,
      DRIVER: item.withDriver ? WITH_DRIVER : undefined,
    },
    specs: [
      { icon: 'people-outline', label: item.capacity ? `${item.capacity} مقعد` : null },
      yearSpec(item),
      rentalDriverSpec(item, WITH_DRIVER),
      mileageSpec(item),
      { icon: 'settings-outline', label: labelOrValue(TRANSMISSION_LABELS, item.transmission) },
    ],
    placeholderIcon: 'bus-outline',
    shareName: 'هذه الحافلة المعروضة',
  }
}
