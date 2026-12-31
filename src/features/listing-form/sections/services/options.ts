import { COMMON_SPECIALIZATIONS, getServiceSpecializationLabel, PROVIDER_TYPES, SERVICE_TYPES, WORKING_DAYS_AR } from '../../../../constants/services'
import type { Choice, IconName } from '../../form/types'

const TYPE_ICONS: Record<string, IconName> = {
  MAINTENANCE: 'wrench',
  CLEANING: 'wash',
  MODIFICATION: 'bolt',
  INSPECTION: 'scan',
  BODYWORK: 'spray',
  ACCESSORIES_INSTALL: 'chip',
  KEYS_LOCKS: 'key',
  TOWING: 'tow',
  OTHER_SERVICE: 'dots',
}

/** Stands for a missing photo of a service. */
export const SERVICE_ART: number = require('../../../../../assets/images/browse/equipment-light.webp')

export const TYPE_CHOICES: Choice[] = SERVICE_TYPES.map(({ id, label }) => ({ value: id, label, icon: TYPE_ICONS[id] }))
export const PROVIDER_CHOICES: Choice[] = PROVIDER_TYPES.map(({ id, label }) => ({ value: id, label }))
export const DAY_CHOICES: Choice[] = WORKING_DAYS_AR.map((day) => ({ value: day, label: day }))

/** The specialisations of one type of service; none until a type is chosen. */
export const specialisationChoices = (serviceType: string | undefined): Choice[] =>
  (COMMON_SPECIALIZATIONS[serviceType ?? ''] ?? []).map((code) => ({ value: code, label: getServiceSpecializationLabel(code) }))

/** The days in the order of the week, whatever order they were chosen in. */
export const inWeekOrder = (days: readonly string[]) => WORKING_DAYS_AR.filter((day) => days.includes(day))

/** The two weeks most workshops keep, each picked in one press. */
export const WEEK_PRESETS: Record<string, readonly string[]> = {
  all: WORKING_DAYS_AR,
  work: WORKING_DAYS_AR.filter((day) => day !== 'الجمعة'),
}

/** The preset the chosen days make up, if they make one. */
export const presetOf = (days: readonly string[]) =>
  Object.keys(WEEK_PRESETS).find((key) => {
    const preset = WEEK_PRESETS[key]
    return preset.length === days.length && preset.every((day) => days.includes(day))
  }) ?? ''
