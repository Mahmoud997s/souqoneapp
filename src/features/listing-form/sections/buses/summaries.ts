import { placeText } from '../../form/LocationField'
import type { FormValues, SpecRow } from '../../form/types'
import { choiceLabel, joined, saleOrRentText, vehicleName } from '../../form/summaries'
import * as choices from './options'
import { busValues } from './values'

export function typeSummary(values: FormValues) {
  const { dealType, busType } = busValues(values)
  return joined(choiceLabel(choices.DEAL_CHOICES, dealType), choiceLabel(choices.TYPE_CHOICES, busType))
}

export function specsSummary(values: FormValues) {
  const { make, model, year, capacity } = busValues(values)
  return joined(make, model, year, capacity ? `${capacity} مقعد` : '')
}

export const priceSummary = saleOrRentText

export const locationSummary = (values: FormValues) => placeText(values)

export function vehicleRows(values: FormValues): SpecRow[] {
  const { make, model } = busValues(values)
  const value = vehicleName(make, model)
  return value ? [{ label: 'الماركة والموديل', value }] : []
}
