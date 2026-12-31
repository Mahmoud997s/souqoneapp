import { placeText } from '../../form/LocationField'
import type { FormValues, SpecRow } from '../../form/types'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { formatNumberWestern, parsePriceAmount } from '../../../../utils/numberFormat'
import * as choices from './options'
import { carValues, hasMileage, isRental } from './values'

const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('، ')
const money = (value: string | undefined, suffix = '') =>
  value ? `${formatNumberWestern(parsePriceAmount(value))} ر.ع${suffix}` : ''

export function typeSummary(values: FormValues) {
  const { dealType, title } = carValues(values)
  return joined(choices.DEAL_CHOICES.find((choice) => choice.value === dealType)?.label, title)
}

export const photosSummary = (values: FormValues) => {
  const count = carValues(values).images?.length ?? 0
  return count > 0 ? countAr(count, COUNT_WORDS.photo) : 'بدون صور'
}

export function specsSummary(values: FormValues) {
  const { make, model, year, mileage } = carValues(values)
  const km = hasMileage(values) && mileage ? `${Number(mileage).toLocaleString('en-US')} كم` : ''
  return joined(make, model, year, km)
}

export function priceSummary(values: FormValues) {
  const { price, dailyPrice, monthlyPrice } = carValues(values)
  const amount = isRental(values)
    ? money(dailyPrice, ' باليوم') || money(monthlyPrice, ' بالشهر')
    : money(price)
  return joined(amount, placeText(values))
}

export function vehicleRows(values: FormValues): SpecRow[] {
  const { make, model, trim } = carValues(values)
  const value = [make, model, trim].filter(Boolean).join(' ')
  return value ? [{ label: 'الماركة والموديل', value, isWide: true }] : []
}
