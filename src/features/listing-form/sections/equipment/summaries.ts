import { getEquipmentMakeLabel } from '../../../../constants/equipmentMakes'
import { placeText } from '../../form/LocationField'
import { choiceLabel, joined, priceText } from '../../form/summaries'
import type { FormValues } from '../../form/types'
import * as choices from './options'
import { equipmentValues, isRental, isWanted } from './values'

export function typeSummary(values: FormValues) {
  const { dealType, equipmentType, title } = equipmentValues(values)
  return joined(choiceLabel(choices.DEAL_CHOICES, dealType), choiceLabel(choices.CATEGORY_CHOICES, equipmentType), title)
}

export function specsSummary(values: FormValues) {
  const { make, model, year, hoursUsed } = equipmentValues(values)
  return joined(getEquipmentMakeLabel(make), model, year, hoursUsed ? `${hoursUsed} ساعة` : '')
}

export function priceSummary(values: FormValues) {
  const { price, dailyPrice, monthlyPrice, budgetMax } = equipmentValues(values)
  if (isWanted(values)) return budgetMax ? `حتى ${priceText(budgetMax)}` : ''
  if (isRental(values)) return priceText(dailyPrice, ' باليوم') || priceText(monthlyPrice, ' بالشهر')
  return joined(priceText(price), placeText(values))
}
