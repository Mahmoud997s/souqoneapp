import React from 'react'
import { SectionBottomBar } from '../../../components/navigation/SectionBottomBar'
import { goBackOrHome } from '../../../navigation/goBackOrHome'
import { BROWSE_TEXTS as T } from '../browseTexts'
import { useBrowseState } from '../hooks/useBrowseState'
import { browseName, type BrowseSection } from '../model/section'
import { BrowseView } from './BrowseView'

/** The browse page of a section, opened by its own route. */
export function BrowsePage({ section }: { section: BrowseSection }) {
  const page = useBrowseState(section)
  const name = browseName(section.id)
  return (
    <BrowseView
      section={section}
      page={page}
      title={name}
      searchPlaceholder={T.searchIn(name)}
      onBack={goBackOrHome}
      bottomBar={<SectionBottomBar onAddPress={section.addListing} />}
    />
  )
}
