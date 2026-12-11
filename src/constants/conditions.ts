import { CONDITION_TYPES } from './cars'
import { BUS_CONDITIONS } from './buses'
import { PART_CONDITIONS, PART_CONDITION_LABELS } from './parts'
import { EQUIPMENT_CONDITIONS, EQUIPMENT_CARD_CONDITION_LABELS } from './equipment'

export interface ConditionOption {
  value: string
  label: string
}

export type ConditionSection = 'cars' | 'buses' | 'parts' | 'equipment'

/**
 * Each section's conditions: the codes its own form offers, in the form's order,
 * with the short words its cards use. Search filters and chips read this.
 */
export const SECTION_CONDITION_OPTIONS: Record<ConditionSection, readonly ConditionOption[]> = {
  cars: CONDITION_TYPES,
  buses: BUS_CONDITIONS.map(({ id, label }) => ({ value: id, label })),
  parts: PART_CONDITIONS.map(({ id }) => ({ value: id, label: PART_CONDITION_LABELS[id] })),
  equipment: EQUIPMENT_CONDITIONS.map(({ id }) => ({ value: id, label: EQUIPMENT_CARD_CONDITION_LABELS[id] })),
}

/** A section's short word for a condition code, or undefined when the section has no such condition. */
export function getSectionConditionLabel(section: ConditionSection, code: string): string | undefined {
  return SECTION_CONDITION_OPTIONS[section].find((option) => option.value === code)?.label
}

/** Condition code -> its short word on the chat banner (new, like new, used), or undefined. */
export function getListingConditionLabel(code: string): string | undefined {
  return getSectionConditionLabel('cars', code)
}
