import React from 'react'
import { SectionBottomBar } from '../../../components/navigation/SectionBottomBar'
import { goBackOrHome } from '../../../navigation/goBackOrHome'
import { useBrowseState } from '../hooks/useBrowseState'
import type { BrowseSection } from '../model/section'
import { BrowseView } from './BrowseView'

/** The browse page of a section, opened by its own route. */
export function BrowsePage({ section }: { section: BrowseSection }) {
  const page = useBrowseState(section)
  return (
    <BrowseView
      section={section}
      page={page}
      onBack={goBackOrHome}
      bottomBar={<SectionBottomBar onAddPress={section.addListing} />}
    />
  )
}
