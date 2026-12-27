import { BROWSE_TEXTS } from '../browseTexts'
import { activeKeys, isLeftOut } from './filterRules'
import { isSwitchKey, type BrowseState, type FilterKey, type Filters } from './filters'
import { filterName, shortName, valueLabel } from './filterWords'
import type { BrowseSection, OptionLists, PillKey } from './section'

/** A quick filter, or the order of the ads. */
export interface Pill {
  key: PillKey
  name: string
  /** What it is set to, or null while it is off. */
  value: string | null
  /** A tap turns it on or off. Any other pill opens a list. */
  isSwitch: boolean
}

/** The place says the smaller of the two that are chosen. */
function placePill({ hasNearMe }: BrowseSection, filters: Filters): Pill {
  const name = hasNearMe ? BROWSE_TEXTS.place : filterName('governorate', filters)
  const chosen = filters.nearMe ? filterName('nearMe', filters) : (filters.wilaya ?? filters.governorate)?.name
  return { key: 'governorate', name, value: chosen ?? null, isSwitch: false }
}

/** The quick bar. */
export function pillsOf(section: BrowseSection, lists: OptionLists, { filters, sort }: BrowseState): Pill[] {
  return section.pills.flatMap((key): Pill[] => {
    if (key === 'sort') {
      return [{ key, name: BROWSE_TEXTS.sort, value: section.sorts?.find(({ id }) => id === sort)?.label ?? null, isSwitch: false }]
    }
    if (isLeftOut(key, filters)) return []
    if (key === 'governorate') return [placePill(section, filters)]
    const isOn = filters[key] !== undefined
    return [{ key, name: shortName(key, filters), value: isOn ? valueLabel(section, lists, filters, key) : null, isSwitch: isSwitchKey(key) }]
  })
}

/** A filter that is on, under the count. */
export interface Chip {
  key: FilterKey
  label: string
}

/** The filters that are on, without the one the circles already show. */
export function chipsOf(section: BrowseSection, lists: OptionLists, { filters }: BrowseState): Chip[] {
  const { options, haveChips = false } = section.circles
  return activeKeys(filters)
    .filter((key) => haveChips || !options.some((circle) => circle.key === key))
    .map((key) => ({ key, label: valueLabel(section, lists, filters, key) }))
}
