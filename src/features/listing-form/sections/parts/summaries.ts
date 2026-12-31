import { placeText } from '../../form/LocationField'
import { choiceLabel, joined, priceText } from '../../form/summaries'
import type { FormValues } from '../../form/types'
import { makeNames } from './CompatibilityField'
import * as choices from './options'
import { partValues } from './values'

export function typeSummary(values: FormValues) {
  const { dealType, partCategory, condition } = partValues(values)
  return joined(
    choiceLabel(choices.DEAL_CHOICES, dealType),
    choiceLabel(choices.CATEGORY_CHOICES, partCategory),
    choiceLabel(choices.CONDITION_CHOICES, condition),
  )
}

export const detailsSummary = (values: FormValues) => partValues(values).title ?? ''

export function fitSummary(values: FormValues) {
  const { compatibleMakes, compatibleModels = [] } = partValues(values)
  return joined(...makeNames(compatibleMakes), ...compatibleModels) || 'غير محدد'
}

export function priceSummary(values: FormValues) {
  return joined(priceText(partValues(values).price), placeText(values))
}
