import { CARD_PART_CATEGORY_SHORT } from '../../../constants/cardShortLabels'
import { getSectionConditionLabel } from '../../../constants/conditions'
import { PART_CATEGORY_LABELS } from '../../../constants/parts'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { getPartPriceLabel } from '../../../utils/cardItemHelpers'
import { resolveMakes } from '../../../utils/partMakes'
import { conditionMarks, dealMarks } from './cardMark'
import type { CardContent } from './cardModel'

const ORIGINAL = 'أصلي'

const categoryLabel = (code: string | undefined) =>
  code && (CARD_PART_CATEGORY_SHORT[code] || PART_CATEGORY_LABELS[code] || code)

export function partCardContent(item: UnifiedCardItem): CardContent {
  const { condition, isOriginal, compatibleMakes = [] } = item
  const [make] = resolveMakes(compatibleMakes, [], { allLabel: 'كل الماركات' }).labels
  return {
    title: item.title || 'قطعة غيار',
    priceLabel: getPartPriceLabel(item),
    isNegotiable: item.isPriceNegotiable === true,
    marks: {
      ...dealMarks(item.dealType),
      ...conditionMarks('parts', condition),
      ORIGINAL: isOriginal ? ORIGINAL : undefined,
    },
    specs: [
      { icon: 'pricetag-outline', label: categoryLabel(item.partCategory) },
      { icon: 'car-outline', label: make },
      { icon: 'checkmark-circle-outline', label: condition && getSectionConditionLabel('parts', condition) },
      { icon: 'ribbon-outline', label: isOriginal ? ORIGINAL : null },
      { icon: 'barcode-outline', label: item.partNumber },
    ],
    placeholderIcon: 'cog-outline',
    shareName: 'هذه القطعة المعروضة',
  }
}
