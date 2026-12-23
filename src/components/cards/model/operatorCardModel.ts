import { operatorAvailabilityLabel } from '../../../constants/operators'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { getEquipmentTypeLabel, getOperatorTypeLabel } from '../../../utils/equipment-mappers'
import { getListingLocationText } from '../../../utils/listingLocation'
import { formatNumberWestern, formatPriceAmount, PRICE_ON_REQUEST } from '../../../utils/numberFormat'
import type { CardSpec, SpecCandidate } from './cardModel'

const FACT_LIMIT = 3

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

function yearsLabel(years: number): string {
  if (years === 1) return 'سنة خبرة'
  if (years === 2) return 'سنتين خبرة'
  return `${formatNumberWestern(years)} ${years <= 10 ? 'سنوات' : 'سنة'}`
}

function factsOf({ operatorType, experienceYears, certificationCount, equipmentTypes = [] }: UnifiedCardItem): CardSpec[] {
  const candidates: SpecCandidate[] = [
    { icon: 'construct-outline', label: operatorType && getOperatorTypeLabel(operatorType) },
    { icon: 'time-outline', label: experienceYears ? yearsLabel(experienceYears) : null },
    { icon: 'ribbon-outline', label: certificationCount ? 'معتمد' : null },
    // A profile can hold one machine twice, by its code and by its old Arabic name.
    ...[...new Set(equipmentTypes.map(getEquipmentTypeLabel))].map((label) => ({ icon: 'pricetag-outline', label }) as const),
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
    place: getListingLocationText(item) || 'سلطنة عمان',
    price,
    priceLabel: price ? `${price.amount} / ${price.period}` : PRICE_ON_REQUEST,
    unavailableLabel: item.isAvailableForWork === false ? operatorAvailabilityLabel(false) : null,
    facts: factsOf(item),
  }
}
