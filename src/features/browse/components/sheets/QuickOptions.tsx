import React from 'react'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import type { BrowseActions } from '../../hooks/useBrowseState'
import { isSameValue } from '../../model/filterRules'
import type { BrowseState, ChoiceKey, Range, RangeKey } from '../../model/filters'
import { filterName, listOf } from '../../model/filterWords'
import { priceRangeLabel, yearRangeLabel, yearRanges } from '../../model/ranges'
import type { BrowseSection, OptionLists } from '../../model/section'
import { OptionRows, type OptionRow } from './OptionRows'

/** A longer list than this is searched, and starts with "all", even where a tap is the answer. */
const LONG_LIST = 12

interface QuickOptionsProps {
  section: BrowseSection
  lists: OptionLists
  state: BrowseState
  actions: BrowseActions
  /** Something was chosen, and the page has it already. */
  onDone: () => void
}

/** The orders the ads can stand in. */
export function SortOptions({ section, state, actions, onDone }: Omit<QuickOptionsProps, 'lists'>) {
  const [first] = section.sorts
  const rows = section.sorts.map(({ id, label }) => ({
    id,
    label,
    isOn: id === (state.sort ?? first.id),
    onPress: () => {
      actions.setSort(id === first.id ? null : id)
      onDone()
    },
  }))
  return <OptionRows name={T.sort} rows={rows} />
}

/** The ranges people think in, for a price or a year. */
export function RangeOptions({ section, state, actions, onDone, of: key }: Omit<QuickOptionsProps, 'lists'> & { of: 'price' | 'year' }) {
  const { filters } = state
  const ranges = key === 'price' ? section.priceScale(filters).ranges : yearRanges()
  const label = key === 'price' ? priceRangeLabel : yearRangeLabel
  const rows = ranges.map((range: Range) => ({
    id: range.join('-'),
    label: label(range),
    isOn: isSameValue(filters[key], range),
    onPress: () => {
      actions.toggleFilter(key satisfies RangeKey, range)
      onDone()
    },
  }))
  return <OptionRows name={filterName(key, filters)} rows={rows} />
}

interface ChoiceOptionsProps extends Pick<QuickOptionsProps, 'section' | 'lists'> {
  of: ChoiceKey
  filters: BrowseState['filters']
  /** The list always starts with "all", as it does where a choice is made for later. */
  hasAll?: boolean
  onPick: (value: string | undefined) => void
}

/** One of the section's own lists. */
export function ChoiceOptions({ section, lists, of: key, filters, hasAll = false, onPick }: ChoiceOptionsProps) {
  const { options, isLoading, retry } = listOf(section, lists, key)
  const chosen = filters[key]
  const rows = options.map(({ value, label, picture }): OptionRow => ({
    id: value,
    label,
    picture: key === 'brand' ? (picture ?? null) : undefined,
    isOn: isSameValue(chosen, value),
    onPress: () => onPick(value),
  }))
  const all: OptionRow = { id: 'any', label: T.all, isOn: chosen === undefined, onPress: () => onPick(undefined) }
  return (
    <OptionRows
      name={filterName(key, filters)}
      rows={rows}
      all={hasAll || options.length > LONG_LIST ? all : undefined}
      longest={hasAll ? undefined : LONG_LIST}
      isLoading={isLoading}
      retry={retry}
    />
  )
}
