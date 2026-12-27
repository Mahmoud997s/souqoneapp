import { useMemo } from 'react'
import { CARD_SERVICE_TYPE_SHORT } from '../../../../constants/cardShortLabels'
import contract from '../../../../constants/options/options-contract.json'
import type { Filters } from '../../model/filters'
import type { Option, OptionLists } from '../../model/section'
import { iconedOptions, optionsOf } from '../shared/optionLists'

/** In the order of the drawing. */
const TYPE_ICONS = {
  MAINTENANCE: 'wrench',
  CLEANING: 'car-wash',
  MODIFICATION: 'car-turbocharger',
  INSPECTION: 'car-search',
  BODYWORK: 'spray',
  ACCESSORIES_INSTALL: 'monitor',
  KEYS_LOCKS: 'key-wireless',
  TOWING: 'tow-truck',
  OTHER_SERVICE: 'dots-horizontal',
} as const

const TYPES = iconedOptions(contract.labels.serviceType, TYPE_ICONS).map((option) =>
  // The one name that takes more than two lines under its icon.
  option.value === 'BODYWORK' ? { ...option, short: CARD_SERVICE_TYPE_SHORT.BODYWORK } : option,
)

/** Each kind of service with what it is made of, and all of them, the kinds in the drawing's order. */
const SPECIALTIES_OF: Record<string, readonly string[]> = contract.serviceSpecializations
const specialtiesOf = (types: readonly string[]): Option[] =>
  optionsOf(contract.labels.serviceSpecializations, types.flatMap((type) => SPECIALTIES_OF[type] ?? []))
const EVERY_SPECIALTY = specialtiesOf(TYPES.map(({ value }) => value))

/** What each filter of the services offers. A chosen service offers its own specialties alone. */
export function useServiceOptions({ serviceType }: Filters): OptionLists {
  return useMemo(
    () => ({
      provider: { options: optionsOf(contract.labels.providerType, contract.providerType) },
      serviceType: { options: TYPES },
      specialties: { options: serviceType ? specialtiesOf([serviceType]) : EVERY_SPECIALTY },
    }),
    [serviceType],
  )
}
