import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { getEquipmentTypeLabel } from '../../../utils/equipment-mappers'
import { formatNumberWestern } from '../../../utils/numberFormat'
import { conditionMarks, dealMarks } from './cardMark'
import type { CardContent } from './cardModel'
import { rentalDriverSpec, vehicleBasics, yearSpec } from './vehicleCardContent'

const WITH_OPERATOR = 'مع مشغّل'

export function equipmentCardContent(item: UnifiedCardItem): CardContent {
  return {
    ...vehicleBasics(item, 'إعلان معدة'),
    marks: {
      ...dealMarks(item.dealType),
      ...conditionMarks('equipment', item.condition),
      DRIVER: item.withDriver ? WITH_OPERATOR : undefined,
    },
    specs: [
      { icon: 'pricetag-outline', label: item.equipmentType ? getEquipmentTypeLabel(item.equipmentType) : null },
      yearSpec(item),
      rentalDriverSpec(item, WITH_OPERATOR),
      { icon: 'time-outline', label: item.hoursUsed ? `${formatNumberWestern(item.hoursUsed)} ساعة` : null },
      { icon: 'business-outline', label: item.make },
    ],
    placeholderIcon: 'construct-outline',
    shareName: 'هذه المعدة المعروضة',
  }
}
