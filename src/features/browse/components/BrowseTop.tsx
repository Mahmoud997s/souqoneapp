import React, { memo, useCallback } from 'react'
import { Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import { SlowNotice } from '../../../components/states/SlowNotice'
import { PullCircle } from '../../../components/ui/motion/PullCircle'
import { useSectionsGlow } from '../../../components/ui/motion/usePhotosGlow'
import { Colors } from '../../../constants/colors'
import { useAppActive } from '../../../hooks/useAppActive'
import { useSlowLoad } from '../../../hooks/useSlowLoad'
import { BROWSE_TEXTS as T } from '../browseTexts'
import type { BrowseScrollValues } from '../hooks/useBrowseScroll'
import type { BrowseActions } from '../hooks/useBrowseState'
import { activeKeys } from '../model/filterRules'
import type { BrowseState, FilterKey, ListKey } from '../model/filters'
import type { Chip } from '../model/pills'
import type { BrowseSection, OptionLists } from '../model/section'
import { FilterButton } from './header/FilterButton'
import { PageHead } from './header/PageHead'
import { SearchField } from './header/SearchField'
import { TypingHint } from './header/TypingHint'
import type { SheetView } from './sheets/sheetParts'
import { StaleBar } from './states/StaleBar'
import { ResultsRow } from './top/ResultsRow'
import { TypeCircles } from './top/TypeCircles'
import { VisualBlock } from './top/VisualBlock'

export interface BrowseTopProps {
  section: BrowseSection
  state: BrowseState
  lists: OptionLists
  chips: readonly Chip[]
  actions: BrowseActions
  scroll: BrowseScrollValues
  /** The page is the one in front. */
  isPageOpen: boolean
  isRefreshing: boolean
  /** "124 سيارة", or null while the ads come. */
  count: string | null
  /** The section has no ads at all: there is nothing to choose from. */
  isSectionEmpty: boolean
  /** The ads on the screen could not be read again. */
  isStale: boolean
  isRetrying: boolean
  onRetry: () => void
  title: string
  searchPlaceholder: string
  onBack?: () => void
  /** What stands under the page's search. */
  underSearch?: React.ReactNode
  onSearchFocus?: (isFocused: boolean) => void
  onOpenSheet: (view: SheetView) => void
  onHeadLayout: (event: LayoutChangeEvent) => void
  onSearchLayout: (event: LayoutChangeEvent) => void
  onResultsLayout: (event: LayoutChangeEvent) => void
}

/** Everything over the first ad. */
export const BrowseTop = memo(function BrowseTop(props: BrowseTopProps) {
  const { section, state, lists, actions, scroll, isPageOpen, isRefreshing, isStale, isSectionEmpty, onOpenSheet } = props
  const { filters } = state
  const { options: circles, link } = section.circles
  const glow = useSectionsGlow({ areShown: scroll.picturesShown, isPageOpen })
  const clearCircles = useCallback(() => circles.forEach(({ key }) => actions.setFilter(key, undefined)), [actions, circles])
  const showAll = useCallback((key: ListKey) => onOpenSheet({ kind: 'pick', key }), [onOpenSheet])
  return (
    <View style={s.top}>
      {Platform.OS === 'ios' && <PullCircle testID="browse-pull-circle" scrollY={scroll.scrollY} isRefreshing={isRefreshing} />}
      <PageHead
        section={section}
        title={props.title}
        share={scroll.head}
        onBack={props.onBack}
        onLayout={props.onHeadLayout}
        onSearchLayout={props.onSearchLayout}
        under={props.underSearch}
      >
        <PageSearch {...props} />
      </PageHead>
      {isStale && <StaleBar isRetrying={props.isRetrying} onRetry={props.onRetry} />}
      {circles.length > 0 && (
        <TypeCircles options={circles} link={link} filters={filters} glow={glow} onToggle={actions.toggleFilter} onAll={clearCircles} />
      )}
      {!isSectionEmpty && (
        <>
          {section.visual && (
            <VisualBlock
              tabs={section.visual}
              lists={lists}
              filters={filters}
              glow={glow}
              onToggle={actions.toggleAnswer}
              onShowAll={showAll}
            />
          )}
          {section.Lead && <section.Lead state={state} actions={actions} />}
          {props.count === null && <SlowLoading />}
          <Results {...props} />
        </>
      )}
    </View>
  )
})

/** A word about a slow connection, once the ads have been long in coming. */
const SlowLoading = () => useSlowLoad(true) && <SlowNotice testID="browse-slow" notice={T.slow} />

/** The page's own search, with the filters' button at its end. */
function PageSearch(props: BrowseTopProps) {
  const { section, state: { text, filters }, actions, scroll, isPageOpen, onOpenSheet } = props
  const isInFront = useAppActive() && isPageOpen
  return (
    <SearchField
      testID="browse-search"
      look="box"
      text={text}
      placeholder={props.searchPlaceholder}
      onChange={actions.setText}
      onSubmit={() => actions.submitText(text)}
      onFocusChange={props.onSearchFocus}
      hint={<TypingHint sentences={section.typing} onScreen={{ areShown: scroll.searchShown, isPageOpen: isInFront }} />}
    >
      <FilterButton
        testID="browse-filters"
        count={activeKeys(filters).length}
        look="inBox"
        onPress={() => onOpenSheet({ kind: 'filters' })}
      />
    </SearchField>
  )
}

function Results({ section, state, chips, count, actions, onOpenSheet, onResultsLayout }: BrowseTopProps) {
  const sort = section.sorts?.find(({ id }) => id === state.sort) ?? section.sorts?.[0]
  const openSort = useCallback(() => onOpenSheet({ kind: 'quick', key: 'sort' }), [onOpenSheet])
  const clear = useCallback((key: FilterKey) => actions.setFilter(key, undefined), [actions])
  const askToClear = useCallback(() => onOpenSheet({ kind: 'reset' }), [onOpenSheet])
  return (
    <ResultsRow
      count={count}
      sort={sort?.label}
      chips={chips}
      onSort={openSort}
      onClear={clear}
      onClearAll={askToClear}
      onLayout={onResultsLayout}
    />
  )
}

const s = StyleSheet.create({ top: { backgroundColor: Colors.page } })
