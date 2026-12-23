import { operatorAvailabilityLabel } from '../../../constants/operators'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { getEquipmentTypeLabel, getOperatorTypeLabel } from '../../../utils/equipment-mappers'
import { formatExperienceYears } from '../../../utils/listing-detail/mapOperatorDetail'
import { getListingLocationText } from '../../../utils/listingLocation'
import { formatPriceAmount, PRICE_ON_REQUEST } from '../../../utils/numberFormat'

const CHIP_LIMIT = 3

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
  /** Said only about an operator who stopped taking work: the drawing has no mark for the others. */
  unavailableLabel: string | null
  /** What they do, how long, certified or not, then what they drive: the first three. */
  chips: string[]
}

function priceOf({ price, priceLabel, currency }: UnifiedCardItem): OperatorPrice | null {
  return price && priceLabel ? { amount: formatPriceAmount(price, currency), period: priceLabel } : null
}

function ratingOf({ averageRating, reviewCount }: UnifiedCardItem): string | null {
  if (!averageRating) return null
  return reviewCount ? `${averageRating.toFixed(1)} (${reviewCount})` : averageRating.toFixed(1)
}

function chipsOf({ operatorType, experienceYears, certificationCount, equipmentTypes = [] }: UnifiedCardItem): string[] {
  const words = [
    operatorType && getOperatorTypeLabel(operatorType),
    experienceYears && formatExperienceYears(experienceYears),
    certificationCount && 'شهادة معتمدة',
    ...equipmentTypes.map(getEquipmentTypeLabel),
  ].flatMap((chip) => chip || [])
  // A profile can hold one machine twice, by its code and by its old Arabic name.
  return [...new Set(words)].slice(0, CHIP_LIMIT)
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
    chips: chipsOf(item),
  }
}
