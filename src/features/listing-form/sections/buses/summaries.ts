import { placeText } from '../../form/LocationField'
import type { FormValues, SpecRow } from '../../form/types'
import { priceText, joined } from '../../form/summaries'
import * as choices from './options'
import { busValues, isRental } from './values'

const labelOf = (options: readonly { value: string; label: string }[], value: string | undefined) =>
  options.find((option) => option.value === value)?.label

export function typeSummary(values: FormValues) {
  const { dealType, busType } = busValues(values)
  return joined(labelOf(choices.DEAL_CHOICES, dealType), labelOf(choices.TYPE_CHOICES, busType))
}

export function specsSummary(values: FormValues) {
  const { make, model, year, capacity } = busValues(values)
  return joined(make, model, year, capacity ? `${capacity} مقعد` : '')
}

export function priceSummary(values: FormValues) {
  const { price, dailyPrice, monthlyPrice } = busValues(values)
  return isRental(values) ? priceText(dailyPrice, ' باليوم') || priceText(monthlyPrice, ' بالشهر') : priceText(price)
}

export const locationSummary = (values: FormValues) => placeText(values)

export function vehicleRows(values: FormValues): SpecRow[] {
  const { make, model } = busValues(values)
  const value = [make, model].filter(Boolean).join(' ')
  return value ? [{ label: 'الماركة والموديل', value, isWide: true }] : []
}
