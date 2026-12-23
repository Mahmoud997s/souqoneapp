import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { getEquipmentTypeLabel } from '../../../utils/equipment-mappers'
import { formatNumberWestern } from '../../../utils/numberFormat'
import { conditionMarks, dealMarks, RENTAL } from './cardMark'
import type { CardContent, SpecCandidate } from './cardModel'
import { vehicleBasics, yearSpec } from './vehicleCardContent'

const WITH_OPERATOR = 'مع مشغّل'

/** Someone renting asks who drives it; someone buying asks how much it has worked. */
function workSpec(item: UnifiedCardItem): SpecCandidate {
  if (item.dealType === RENTAL && item.withDriver) return { icon: 'person-outline', label: WITH_OPERATOR }
  return { icon: 'time-outline', label: item.hoursUsed ? `${formatNumberWestern(item.hoursUsed)} ساعة` : null }
}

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
      workSpec(item),
      { icon: 'business-outline', label: item.make },
    ],
    placeholderIcon: 'construct-outline',
    shareName: 'هذه المعدة المعروضة',
  }
}
