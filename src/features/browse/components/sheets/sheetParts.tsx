import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { StateButton } from '../../../../components/states/StateButton'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { SECTION_NAMES } from '../../../../constants/sectionNames'
import { Typography } from '../../../../constants/typography'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import type { BrowseActions } from '../../hooks/useBrowseState'
import { withFilter } from '../../model/filterRules'
import { isPlaceKey, type BrowseState, type ChoiceKey, type PlaceKey, type PlaceRef } from '../../model/filters'
import { filterName } from '../../model/filterWords'
import type { BrowseSection, OptionLists, PillKey } from '../../model/section'
import { FiltersFoot } from './FiltersFoot'
import { FiltersForm, type Draft } from './FiltersForm'
import { PlaceOptions } from './PlaceOptions'
import { ChoiceOptions, RangeOptions, SortOptions } from './QuickOptions'

/** What the sheet shows. */
export type SheetView =
  | { kind: 'filters' }
  /** The list of one filter, chosen for the draft. */
  | { kind: 'pick'; key: ChoiceKey | PlaceKey }
  /** The orders, or a list or ranges that the page takes at once. */
  | { kind: 'quick'; key: Exclude<PillKey, 'governorate'> }
  /** A governorate, and then a wilaya of it, that the page takes at once. */
  | { kind: 'place'; governorate: PlaceRef | null }
  | { kind: 'reset' }

export interface SheetParts {
  title: string
  body: React.ReactElement
  back?: () => void
  footer?: React.ReactElement
}

/** What every part of the sheet works with. */
export interface SheetContext {
  section: BrowseSection
  /** What the page asks for now. */
  state: BrowseState
  lists: OptionLists
  actions: BrowseActions
  /** The filters being chosen, and the lists that go with them. */
  draft: Draft
  draftLists: OptionLists
  setDraft: (draft: Draft) => void
  /** The less used filters are open too. */
  isLong: boolean
  setLong: (isLong: boolean) => void
  /** The page's words with the draft's filters. */
  asked: BrowseState
  show: (view: SheetView) => void
  close: () => void
}

export function sheetParts(view: SheetView, context: SheetContext): SheetParts {
  switch (view.kind) {
    case 'filters':
      return filtersParts(context)
    case 'pick':
      return pickParts(view.key, context)
    case 'quick':
      return quickParts(view.key, context)
    case 'place':
      return placeParts(view.governorate, context)
    case 'reset':
      return resetParts(context)
  }
}

function filtersParts(context: SheetContext): SheetParts {
  const { section, draft, draftLists, setDraft, isLong, setLong, asked, actions, show, close } = context
  const showResults = () => {
    actions.apply(draft.filters, draft.sort)
    close()
  }
  return {
    title: T.filters,
    body: (
      <FiltersForm
        section={section}
        lists={draftLists}
        draft={draft}
        isLong={isLong}
        onChange={setDraft}
        onLong={setLong}
        onPick={(key) => show({ kind: 'pick', key })}
      />
    ),
    footer: <FiltersFoot section={section} asked={asked} onWipe={() => setDraft({ filters: {}, sort: null })} onShow={showResults} />,
  }
}

function pickParts(key: ChoiceKey | PlaceKey, { section, draft, draftLists, setDraft, show }: SheetContext): SheetParts {
  const { filters } = draft
  const back = () => show({ kind: 'filters' })
  const set = (next: Draft['filters']) => {
    setDraft({ ...draft, filters: next })
    back()
  }
  const body = isPlaceKey(key) ? (
    <PlaceOptions
      within={key === 'wilaya' ? (filters.governorate ?? null) : null}
      chosen={filters[key]}
      allLabel={T.all}
      onPick={(place) => set(withFilter(filters, key, place ?? undefined))}
    />
  ) : (
    <ChoiceOptions section={section} lists={draftLists} of={key} filters={filters} hasAll onPick={(value) => set(withFilter(filters, key, value))} />
  )
  return { title: filterName(key, filters), body, back }
}

function quickParts(key: Exclude<PillKey, 'governorate'>, { section, state, lists, actions, close }: SheetContext): SheetParts {
  if (key === 'sort') return { title: T.sort, body: <SortOptions section={section} state={state} actions={actions} onDone={close} /> }
  const { filters } = state
  const title = filterName(key, filters)
  if (key === 'price' || key === 'year') {
    return { title, body: <RangeOptions of={key} section={section} state={state} actions={actions} onDone={close} /> }
  }
  const pick = (value: string | undefined) => {
    if (value === undefined) actions.setFilter(key, undefined)
    else actions.toggleFilter(key, value)
    close()
  }
  return { title, body: <ChoiceOptions of={key} section={section} lists={lists} filters={filters} onPick={pick} /> }
}

function placeParts(governorate: PlaceRef | null, { state, actions, show, close }: SheetContext): SheetParts {
  const { filters } = state
  if (!governorate) {
    const open = (place: PlaceRef | null) => {
      if (place) return show({ kind: 'place', governorate: place })
      actions.setFilter('governorate', undefined)
      close()
    }
    return {
      title: T.place,
      body: <PlaceOptions within={null} chosen={filters.governorate} allLabel={T.allGovernorates} leads onPick={open} />,
    }
  }
  const pick = (wilaya: PlaceRef | null) => {
    actions.setFilter('governorate', governorate)
    if (wilaya) actions.setFilter('wilaya', wilaya)
    close()
  }
  const isHere = filters.governorate?.id === governorate.id
  return {
    title: governorate.name,
    body: (
      <PlaceOptions
        within={governorate}
        chosen={isHere ? filters.wilaya : undefined}
        allLabel={T.allWilayas(governorate.name)}
        onPick={pick}
      />
    ),
    back: () => show({ kind: 'place', governorate: null }),
  }
}

function resetParts({ section, actions, close }: SheetContext): SheetParts {
  const clear = () => {
    actions.clearFilters()
    close()
  }
  return {
    title: T.reset.title,
    body: (
      <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {T.reset.text(SECTION_NAMES[section.id])}
      </Text>
    ),
    footer: (
      <View style={s.buttons}>
        <StateButton testID="browse-reset" label={T.clearAll} icon="checkmark-circle-outline" onPress={clear} />
        <StateButton testID="browse-reset-cancel" look="soft" label={T.reset.cancel} icon="close" onPress={close} />
      </View>
    ),
  }
}

const s = StyleSheet.create({
  text: { marginBottom: 16, ...Typography.body.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  buttons: { flexDirection: 'row', gap: 8 },
})
