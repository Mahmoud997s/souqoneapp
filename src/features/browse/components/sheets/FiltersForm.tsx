import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import { isChosen, isLeftOut, withFilter, withToggled } from '../../model/filterRules'
import type { Filters, ListKey, PlaceKey } from '../../model/filters'
import { filterName, listOf, valueLabel, waitsFor } from '../../model/filterWords'
import type { BrowseSection, OptionLists, SheetRow } from '../../model/section'
import { ChipsRow } from './ChipsRow'
import { NearMeRow } from './NearMeRow'
import { PickRow } from './PickRow'
import { SliderRow } from './SliderRow'
import { SwitchRow } from './SwitchRow'
import { TextRow } from './TextRow'

/** Filters being chosen, which the page does not know of yet. */
export interface Draft {
  filters: Filters
  sort: string | null
}

export interface FiltersFormProps {
  section: BrowseSection
  lists: OptionLists
  draft: Draft
  /** The less used filters are open too. */
  isLong: boolean
  onChange: (draft: Draft) => void
  onLong: (isLong: boolean) => void
  /** Opens the list of one filter. */
  onPick: (key: ListKey | PlaceKey) => void
}

/** Every filter of the section. The less used ones stand behind a button. */
export function FiltersForm(props: FiltersFormProps) {
  const { section, isLong, onLong } = props
  const { main, more } = section.sheet
  return (
    <ScrollView style={s.form} showsVerticalScrollIndicator={false} testID="browse-filters-form">
      {main.map((row) => (
        <FormRow key={rowKey(row)} row={row} {...props} />
      ))}
      {more.length > 0 && (
        <Pressable
          testID="browse-more-filters"
          style={s.more}
          onPress={() => onLong(!isLong)}
          accessibilityRole="button"
          accessibilityState={{ expanded: isLong }}
        >
          <Text style={s.moreText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {isLong ? T.less : T.more}
          </Text>
          <Ionicons name={isLong ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.primaryStrong} />
        </Pressable>
      )}
      {isLong && more.map((row) => <FormRow key={rowKey(row)} row={row} {...props} />)}
    </ScrollView>
  )
}

const rowKey = (row: SheetRow) => (row.kind === 'sort' ? row.kind : row.key)

function FormRow({ row, section, lists, draft, onChange, onPick }: FiltersFormProps & { row: SheetRow }) {
  const { filters, sort } = draft
  const change = (next: Filters) => onChange({ ...draft, filters: next })
  if (row.kind === 'sort') {
    const { sorts = [] } = section
    const first = sorts[0]?.id
    return (
      <ChipsRow
        name={T.sort}
        options={sorts.map((option) => ({ ...option, isOn: option.id === (sort ?? first) }))}
        onPress={(id) => onChange({ ...draft, sort: id === first ? null : id })}
      />
    )
  }
  const { key } = row
  if (isLeftOut(key, filters)) return null
  const name = filterName(key, filters)
  switch (row.kind) {
    case 'chips':
      return (
        <ChipsRow
          name={name}
          options={listOf(section, lists, row.key).options.map(({ value, label }) => ({
            id: value,
            label,
            isOn: isChosen(filters, row.key, value),
          }))}
          onPress={(value) => change(withToggled(filters, row.key, value))}
        />
      )
    case 'pick':
      return (
        <PickRow
          testID={`browse-pick-${key}`}
          name={row.title ?? name}
          value={valueLabel(section, lists, filters, key)}
          waits={waitsFor(key, filters)}
          onPress={() => onPick(row.key)}
        />
      )
    case 'text':
      return (
        <TextRow
          testID={`browse-write-${key}`}
          name={name}
          example={row.example}
          value={filters[row.key] ?? ''}
          onChange={(text) => change(withFilter(filters, row.key, text.trim() ? text : undefined))}
        />
      )
    case 'switch':
      return (
        <SwitchRow
          testID={`browse-switch-${key}`}
          name={name}
          note={row.note}
          isOn={filters[row.key] === true}
          onPress={() => change(withToggled(filters, row.key, true))}
        />
      )
    case 'near':
      return <NearMeRow look="switch" isOn={filters.nearMe !== undefined} onChange={(place) => change(withFilter(filters, 'nearMe', place))} />
    case 'slider': {
      const scale = row.key === 'price' ? section.priceScale?.(filters) : row.scale
      return (
        scale && (
          <SliderRow
            name={name}
            measure={row.key}
            scale={{ min: 0, ...scale }}
            value={filters[row.key]}
            onChange={(value) => change(withFilter(filters, row.key, value))}
          />
        )
      )
    }
  }
}

const s = StyleSheet.create({
  form: { flexGrow: 0, flexShrink: 1 },
  more: { minHeight: BROWSE.sheet.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  moreText: { ...BROWSE.sheet.title, color: Colors.primaryStrong, writingDirection: 'rtl' },
})
