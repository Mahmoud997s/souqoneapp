import { placeText } from '../../form/LocationField'
import type { FormValues, SpecRow } from '../../form/types'
import { joined, priceText } from '../../form/summaries'
import * as choices from './options'
import { carValues, hasMileage, isRental } from './values'

export function typeSummary(values: FormValues) {
  const { dealType, title } = carValues(values)
  return joined(choices.DEAL_CHOICES.find((choice) => choice.value === dealType)?.label, title)
}

export function specsSummary(values: FormValues) {
  const { make, model, year, mileage } = carValues(values)
  const km = hasMileage(values) && mileage ? `${Number(mileage).toLocaleString('en-US')} كم` : ''
  return joined(make, model, year, km)
}

export function priceSummary(values: FormValues) {
  const { price, dailyPrice, monthlyPrice } = carValues(values)
  const amount = isRental(values)
    ? priceText(dailyPrice, ' باليوم') || priceText(monthlyPrice, ' بالشهر')
    : priceText(price)
  return joined(amount, placeText(values))
}

export function vehicleRows(values: FormValues): SpecRow[] {
  const { make, model, trim } = carValues(values)
  const value = [make, model, trim].filter(Boolean).join(' ')
  return value ? [{ label: 'الماركة والموديل', value, isWide: true }] : []
}
