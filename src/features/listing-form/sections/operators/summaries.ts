import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { choiceLabel, joined, priceText } from '../../form/summaries'
import type { FormValues } from '../../form/types'
import { EQUIPMENT_CHOICES, ROLE_CHOICES } from './options'
import { operatorValues } from './values'

export function roleSummary(values: FormValues) {
  const { operatorType, experienceYears } = operatorValues(values)
  const years = Number(experienceYears)
  return joined(choiceLabel(ROLE_CHOICES, operatorType), years > 0 ? countAr(years, COUNT_WORDS.year) : '')
}

export function equipmentSummary(values: FormValues) {
  const { equipmentTypes = [] } = operatorValues(values)
  return joined(...equipmentTypes.map((type) => choiceLabel(EQUIPMENT_CHOICES, type)))
}

export function rateSummary(values: FormValues) {
  const { dailyRate, hourlyRate, governorateName } = operatorValues(values)
  return joined(priceText(dailyRate, ' باليوم') || priceText(hourlyRate, ' بالساعة'), governorateName)
}
