import { placeText } from '../../form/LocationField'
import type { FormValues, SpecRow } from '../../form/types'
import { choiceLabel, joined, saleOrRentText, vehicleName } from '../../form/summaries'
import * as choices from './options'
import { carValues, hasMileage } from './values'

export function typeSummary(values: FormValues) {
  const { dealType, title } = carValues(values)
  return joined(choiceLabel(choices.DEAL_CHOICES, dealType), title)
}

export function specsSummary(values: FormValues) {
  const { make, model, year, mileage } = carValues(values)
  const km = hasMileage(values) && mileage ? `${Number(mileage).toLocaleString('en-US')} كم` : ''
  return joined(make, model, year, km)
}

export const priceSummary = (values: FormValues) => joined(saleOrRentText(values), placeText(values))

export function vehicleRows(values: FormValues): SpecRow[] {
  const { make, model, trim } = carValues(values)
  const value = vehicleName(make, model, trim)
  return [{ label: 'الماركة والموديل', value, isWide: true }]
}
