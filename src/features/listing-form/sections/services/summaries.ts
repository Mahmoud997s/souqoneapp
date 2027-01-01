import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { choiceLabel, joined, priceText } from '../../form/summaries'
import type { FormValues } from '../../form/types'
import * as choices from './options'
import { hourRows } from './ScheduleFields'
import { serviceValues } from './values'

export function providerSummary(values: FormValues) {
  const { serviceType, providerName } = serviceValues(values)
  return joined(choiceLabel(choices.TYPE_CHOICES, serviceType), providerName)
}

export const detailsSummary = (values: FormValues) => serviceValues(values).title ?? ''

export function scheduleSummary(values: FormValues) {
  const days = serviceValues(values).workingDays ?? []
  const hours = hourRows(values).map((row) => row.value && `${row.label} ${row.value}`)
  return joined(days.length > 0 ? countAr(days.length, COUNT_WORDS.day) : '', ...hours) || 'غير محدد'
}

export function priceSummary(values: FormValues) {
  const { priceFrom, governorateName } = serviceValues(values)
  return joined(priceFrom ? `من ${priceText(priceFrom)}` : '', governorateName)
}
