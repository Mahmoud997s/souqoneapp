import type { OptionLists } from '../../model/section'
import { MACHINE_TYPES } from '../shared/machineTypes'

/** Whole years, both ends in. */
export const EXPERIENCE = [
  { value: '0-1', label: 'أقل من سنتين', min: undefined, max: 1 },
  { value: '2-5', label: '2 إلى 5 سنوات', min: 2, max: 5 },
  { value: '5-10', label: '5 إلى 10 سنوات', min: 5, max: 10 },
  { value: '11', label: 'أكثر من 10 سنوات', min: 11, max: undefined },
] as const

const LISTS: OptionLists = {
  equipmentType: { options: MACHINE_TYPES },
  experience: { options: EXPERIENCE },
}

/** What each filter of the operators offers. */
export const useOperatorOptions = (): OptionLists => LISTS
