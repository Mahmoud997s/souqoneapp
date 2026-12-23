import type { UnifiedCardItem } from '../types/unified-card.types'
import { PRICE_ON_REQUEST, formatNumberWestern, formatPriceAmount, parsePriceAmount } from './numberFormat'

/** Names a card in a list that mixes sections, where two can share an id. */
export function cardKey(item: UnifiedCardItem): string {
  return `${item.contactEntityType}:${item.id}`
}

type PriceFields = Pick<UnifiedCardItem, 'price' | 'priceText' | 'currency'>
type VehiclePriceFields = PriceFields & Pick<UnifiedCardItem, 'priceLabel' | 'dailyPrice' | 'monthlyPrice'>

interface VehiclePriceOptions {
  /** The card treats this listing as a rental (each section has its own rental listing types). */
  isRental: boolean
}

/**
 * The price line of a car, a bus or a piece of equipment. The mapper's own words win ("on request",
 * a wanted budget), then the price with its rental period: the one the mapper named, else the day, else the month.
 */
export function getVehiclePriceLabel(item: VehiclePriceFields, { isRental }: VehiclePriceOptions): string {
  const { price, priceText, priceLabel, dailyPrice, monthlyPrice, currency } = item
  if (priceText) return priceText
  const amount = price || dailyPrice || monthlyPrice
  if (!amount) return PRICE_ON_REQUEST
  if (isRental && !priceLabel) {
    if (dailyPrice) return `${formatPriceAmount(dailyPrice, currency)} / يوم`
    if (monthlyPrice) return `${formatPriceAmount(monthlyPrice, currency)} / شهر`
  }
  const line = formatPriceAmount(amount, currency)
  return isRental && priceLabel ? `${line} / ${priceLabel}` : line
}

/** The price line of a part. Unlike a vehicle's, a real price beats the mapper's words. */
export function getPartPriceLabel({ price, priceText, currency }: PriceFields): string {
  return price ? formatPriceAmount(price, currency) : priceText || PRICE_ON_REQUEST
}

/** The price line of a service: "from", a range when there is a higher price, "up to" when that one is alone. */
export function getServicePriceLabel(item: PriceFields & Pick<UnifiedCardItem, 'priceTo'>): string {
  const { priceText, currency } = item
  // A chat's banner calls this with prices no mapper read.
  const price = parsePriceAmount(item.price)
  const priceTo = parsePriceAmount(item.priceTo)
  if (price > 0) {
    return priceTo > price
      ? `${formatNumberWestern(price)} - ${formatPriceAmount(priceTo, currency)}`
      : `من ${formatPriceAmount(price, currency)}`
  }
  if (priceTo > 0) return `حتى ${formatPriceAmount(priceTo, currency)}`
  return priceText || PRICE_ON_REQUEST
}
