import { choiceLabel, joined, priceText } from '../../form/summaries'
import type { FormValues } from '../../form/types'
import { fitRows } from './CompatibilityField'
import * as choices from './options'
import { partValues } from './values'
import { yearRows } from './YearRangeField'

export function typeSummary(values: FormValues) {
  const { dealType, partCategory, condition } = partValues(values)
  return joined(
    choiceLabel(choices.DEAL_CHOICES, dealType),
    choiceLabel(choices.CATEGORY_CHOICES, partCategory),
    choiceLabel(choices.CONDITION_CHOICES, condition),
  )
}

export const detailsSummary = (values: FormValues) => partValues(values).title ?? ''

/** The same words the review lists under the step: kinds, brands, models and years. */
export const fitSummary = (values: FormValues) =>
  joined(...[...fitRows(values), ...yearRows(values)].map((row) => row.value)) || 'غير محدد'

export function priceSummary(values: FormValues) {
  const { price, governorateName } = partValues(values)
  return joined(priceText(price), governorateName)
}
