import { CARD_OPERATOR_TYPE_SHORT } from '../../../constants/cardShortLabels'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { countAr, type CountWords } from '../../../utils/countAr'
import { equipmentTypeLabels } from '../../../utils/equipment-mappers'
import { labelOrValue } from '../../../utils/labelOrValue'
import { formatPriceAmount, PRICE_ON_REQUEST } from '../../../utils/numberFormat'
import type { CardSpec, SpecCandidate } from './cardModel'
import { COUNT_WORDS } from '../../../utils/countWords'

const FACT_LIMIT = 3
const NOT_AVAILABLE = 'ما متفرّغ للشغل'

export interface OperatorPrice {
  amount: string
  /** "يوم" or "ساعة". */
  period: string
}

/** Everything the operator card says. */
export interface OperatorCardModel {
  name: string
  photo: string | undefined
  /** "4.9 (32)", or nothing before the first review. */
  rating: string | null
  place: string
  /** Null when the operator is asked for the wage. */
  price: OperatorPrice | null
  priceLabel: string
  /** Said only about an operator who stopped taking work. */
  unavailableLabel: string | null
  /** What they do, how long, certified or not, then what they drive: the first three. */
  facts: CardSpec[]
}

function priceOf({ price, priceLabel, currency }: UnifiedCardItem): OperatorPrice | null {
  return price && priceLabel ? { amount: formatPriceAmount(price, currency), period: priceLabel } : null
}

function ratingOf({ averageRating, reviewCount }: UnifiedCardItem): string | null {
  if (!averageRating) return null
  return reviewCount ? `${averageRating.toFixed(1)} (${reviewCount})` : averageRating.toFixed(1)
}

/** The first two say of what: alone, "سنتين" would not. */
const [YEAR, TWO_YEARS, YEARS, MANY_YEARS] = COUNT_WORDS.year
const EXPERIENCE_WORDS: CountWords = [`${YEAR} خبرة`, `${TWO_YEARS} خبرة`, YEARS, MANY_YEARS]

function factsOf({ operatorType, experienceYears, certificationCount, equipmentTypes = [] }: UnifiedCardItem): CardSpec[] {
  const candidates: SpecCandidate[] = [
    { icon: 'construct-outline', label: operatorType && labelOrValue(CARD_OPERATOR_TYPE_SHORT, operatorType) },
    { icon: 'time-outline', label: experienceYears ? countAr(experienceYears, EXPERIENCE_WORDS) : null },
    { icon: 'ribbon-outline', label: certificationCount ? 'معتمد' : null },
    ...equipmentTypeLabels(equipmentTypes).map((label) => ({ icon: 'pricetag-outline', label }) as const),
  ]
  return candidates.flatMap(({ icon, label }) => (label ? [{ icon, label }] : [])).slice(0, FACT_LIMIT)
}

/** That they take no work now stands first, beside what they do: a third fact would be cut on a narrow card. */
export function factsWithAvailability({ facts, unavailableLabel }: OperatorCardModel): CardSpec[] {
  if (!unavailableLabel) return facts
  return [{ icon: 'pause-circle-outline', label: unavailableLabel, isWarning: true }, ...facts.slice(0, 1)]
}

export function getOperatorCardModel(item: UnifiedCardItem): OperatorCardModel {
  const price = priceOf(item)
  return {
    name: item.sellerName || item.title || 'مشغل في سوق ون',
    photo: item.profileImageUrl || item.sellerAvatarUrl,
    rating: ratingOf(item),
    place: item.governorate || 'سلطنة عمان',
    price,
    priceLabel: price ? `${price.amount} / ${price.period}` : PRICE_ON_REQUEST,
    unavailableLabel: item.isAvailableForWork === false ? NOT_AVAILABLE : null,
    facts: factsOf(item),
  }
}
