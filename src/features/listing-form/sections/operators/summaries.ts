import { placeText } from '../../form/LocationField'
import { choiceLabel, joined, priceText } from '../../form/summaries'
import type { FormValues } from '../../form/types'
import { EQUIPMENT_CHOICES, ROLE_CHOICES } from './options'
import { operatorValues } from './values'

export function roleSummary(values: FormValues) {
  const { operatorType, experienceYears } = operatorValues(values)
  return joined(choiceLabel(ROLE_CHOICES, operatorType), experienceYears ? `خبرة ${experienceYears} سنة` : '')
}

export function equipmentSummary(values: FormValues) {
  const { equipmentTypes = [] } = operatorValues(values)
  return joined(...equipmentTypes.map((type) => choiceLabel(EQUIPMENT_CHOICES, type)))
}

export function rateSummary(values: FormValues) {
  const { dailyRate, hourlyRate } = operatorValues(values)
  return joined(priceText(dailyRate, ' باليوم') || priceText(hourlyRate, ' بالساعة'), placeText(values))
}
