import React from 'react'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import type { BrowseActions } from '../../hooks/useBrowseState'
import { isChosen, isSameValue } from '../../model/filterRules'
import type { BrowseState, ListKey, MoneyKey, Range, RangeKey } from '../../model/filters'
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
export function SortOptions({ section: { sorts = [] }, state, actions, onDone }: Omit<QuickOptionsProps, 'lists'>) {
  const first = sorts[0]?.id
  const rows = sorts.map(({ id, label }) => ({
    id,
    label,
    isOn: id === (state.sort ?? first),
    onPress: () => {
      actions.setSort(id === first ? null : id)
      onDone()
    },
  }))
  return <OptionRows name={T.sort} rows={rows} />
}

/** The ranges people think in, for a price, a wage or a year. */
export function RangeOptions({ section, state, actions, onDone, of: key }: Omit<QuickOptionsProps, 'lists'> & { of: MoneyKey | 'year' }) {
  const { filters } = state
  const ranges = key === 'year' ? yearRanges() : (section.priceScale?.(filters).ranges ?? [])
  const label = key === 'year' ? yearRangeLabel : priceRangeLabel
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
  of: ListKey
  filters: BrowseState['filters']
  /** The list always starts with "all", as it does where a choice is made for later. */
  hasAll?: boolean
  onPick: (value: string | undefined) => void
}

/** One of the section's own lists. */
export function ChoiceOptions({ section, lists, of: key, filters, hasAll = false, onPick }: ChoiceOptionsProps) {
  const { options, isLoading, retry } = listOf(section, lists, key)
  const rows = options.map(({ value, label, picture }): OptionRow => ({
    id: value,
    label,
    picture: key === 'brand' ? (picture ?? null) : undefined,
    isOn: isChosen(filters, key, value),
    onPress: () => onPick(value),
  }))
  const all: OptionRow = { id: 'any', label: T.all, isOn: filters[key] === undefined, onPress: () => onPick(undefined) }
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
