import { getEquipmentMakeLabel } from '../../../../constants/equipmentMakes'
import { choiceLabel, joined, priceText } from '../../form/summaries'
import type { FormValues } from '../../form/types'
import * as choices from './options'
import { isRental, isWanted } from '../../form/deal'
import { equipmentValues } from './values'

export function typeSummary(values: FormValues) {
  const { dealType, equipmentType } = equipmentValues(values)
  return joined(choiceLabel(choices.DEAL_CHOICES, dealType), choiceLabel(choices.CATEGORY_CHOICES, equipmentType))
}

export function specsSummary(values: FormValues) {
  const { make, model, year } = equipmentValues(values)
  return joined(getEquipmentMakeLabel(make), model, year)
}

export function priceSummary(values: FormValues) {
  const { price, dailyPrice, monthlyPrice, budgetMax, governorateName } = equipmentValues(values)
  if (isWanted(values)) return joined(budgetMax ? `حتى ${priceText(budgetMax)}` : '', governorateName)
  return joined(priceText(isRental(values) ? dailyPrice || monthlyPrice : price), governorateName)
}
