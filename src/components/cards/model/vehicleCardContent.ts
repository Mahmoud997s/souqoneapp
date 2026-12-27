import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { getVehiclePriceLabel } from '../../../utils/cardItemHelpers'
import { RENTAL, SALE } from './cardMark'
import { formatCardMileage } from './cardMileage'
import type { CardContent, SpecCandidate } from './cardModel'

export const WITH_DRIVER = 'مع سايق'

/** The title, price and "negotiable" that cars, buses and equipment work out the same way. */
export function vehicleBasics(
  item: UnifiedCardItem,
  untitled: string,
): Pick<CardContent, 'title' | 'priceLabel' | 'isNegotiable'> {
  return {
    title: item.title || [item.make, item.model, item.year].filter(Boolean).join(' ') || untitled,
    priceLabel: getVehiclePriceLabel(item, { isRental: item.dealType === RENTAL }),
    isNegotiable: item.dealType === SALE && item.isPriceNegotiable === true,
  }
}

export const yearSpec = (item: UnifiedCardItem): SpecCandidate => ({
  icon: 'calendar-outline',
  label: item.year ? String(item.year) : null,
})

/** Who drives a rented vehicle: someone renting asks that before how it is built or how far it has gone. */
export const rentalDriverSpec = (item: UnifiedCardItem, words: string): SpecCandidate => ({
  icon: 'person-outline',
  label: item.dealType === RENTAL && item.withDriver ? words : null,
})

export const mileageSpec = (item: UnifiedCardItem): SpecCandidate => ({
  icon: 'speedometer-outline',
  label: formatCardMileage(item.mileage),
})
