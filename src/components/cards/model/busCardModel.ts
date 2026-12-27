import { TRANSMISSION_LABELS } from '../../../constants/cars'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { labelOrValue } from '../../../utils/labelOrValue'
import { conditionMarks, dealMarks } from './cardMark'
import type { CardContent } from './cardModel'
import { mileageSpec, rentalDriverSpec, vehicleBasics, WITH_DRIVER, yearSpec } from './vehicleCardContent'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'

export function busCardContent(item: UnifiedCardItem): CardContent {
  return {
    ...vehicleBasics(item, 'إعلان باص'),
    marks: {
      ...dealMarks(item.dealType),
      ...conditionMarks('buses', item.condition),
      CONTRACT: item.hasContract ? 'بيع بعقد' : undefined,
      DRIVER: item.withDriver ? WITH_DRIVER : undefined,
    },
    specs: [
      { icon: 'people-outline', label: item.capacity ? countAr(item.capacity, COUNT_WORDS.seat) : null },
      yearSpec(item),
      rentalDriverSpec(item, WITH_DRIVER),
      mileageSpec(item),
      { icon: 'settings-outline', label: labelOrValue(TRANSMISSION_LABELS, item.transmission) },
    ],
    placeholderIcon: 'bus-outline',
    shareName: 'هذا الباص المعروض',
  }
}
