import React from 'react'
import { StyleSheet } from 'react-native'
import { StateBlock } from '../../../../components/states/StateBlock'
import { StateButton } from '../../../../components/states/StateButton'
import { StatePanel } from '../../../../components/states/StatePanel'
import { Colors } from '../../../../constants/colors'
import { HOME_CATEGORIES } from '../../../../constants/homeCategories'
import { SECTION_NAMES } from '../../../../constants/sectionNames'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import type { BrowseSection } from '../../model/section'

interface SectionEmptyProps {
  section: BrowseSection
  onAdd: () => void
  onRefresh: () => void
}

/** The section itself has no ads. */
export function SectionEmpty({ section, onAdd, onRefresh }: SectionEmptyProps) {
  const icon = HOME_CATEGORIES.find(({ id }) => id === section.id)?.icon
  const { title, text, add } = section.whenEmpty ?? { ...T.empty, title: T.empty.title(SECTION_NAMES[section.id]) }
  return (
    <StatePanel style={s.section}>
      <StateBlock testID="browse-empty" art="empty" icon={icon} title={title} text={text}>
        <StateButton testID="browse-empty-add" label={add} icon="add" onPress={onAdd} />
        <StateButton testID="browse-empty-refresh" look="soft" label={T.empty.refresh} icon="refresh" onPress={onRefresh} />
      </StateBlock>
    </StatePanel>
  )
}

/** This much of what was typed is said back. */
const LONGEST_ECHO = 24

interface NoMatchesProps {
  title: string
  /** What was searched for. */
  text: string
  hasFilters: boolean
  onClearFilters: () => void
  onClearText: () => void
}

/** The section has ads, and none is what was asked for. It offers to take off what stands in the way. */
export function NoMatches({ title, text, hasFilters, onClearFilters, onClearText }: NoMatchesProps) {
  const { noMatches: words } = T
  return (
    <StatePanel style={s.matches}>
      <StateBlock
        testID="browse-no-matches"
        art="none"
        title={text ? words.titleFor(text.slice(0, LONGEST_ECHO)) : title}
        text={hasFilters ? words.fewerFilters : words.checkText}
      >
        {hasFilters && <StateButton testID="browse-clear-filters" label={words.clearFilters} icon="refresh" onPress={onClearFilters} />}
        {text !== '' && (
          <StateButton testID="browse-clear-text" look={hasFilters ? 'soft' : 'main'} label={T.clearSearch} icon="close" onPress={onClearText} />
        )}
      </StateBlock>
    </StatePanel>
  )
}

const s = StyleSheet.create({
  section: { minHeight: BROWSE.emptySectionHeight, backgroundColor: Colors.cardSoftSurface },
  matches: { minHeight: BROWSE.emptyHeight, backgroundColor: Colors.cardSoftSurface },
})
