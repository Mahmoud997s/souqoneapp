import React, { useCallback, useMemo, useState } from 'react'
import { BackHandler, Keyboard } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { BrowseView, type SearchPlace } from '../browse/components/BrowseView'
import type { BrowseScrollValues } from '../browse/hooks/useBrowseScroll'
import { browseName } from '../browse/model/section'
import { OpenSection } from './components/searchSections'
import { SectionSheet } from './components/SectionSheet'
import { SectionSwitcher } from './components/SectionSwitcher'
import { Suggestions } from './components/Suggestions'
import { useSearchPage } from './hooks/useSearchPage'
import { SEARCH_SECTIONS } from './model/sections'
import { SEARCH_TEXTS as T } from './searchTexts'

/**
 * The search tab: the page of a section with a switcher of sections, and «all» as one more of them. Choosing a
 * section shows its own page, with the words that were written kept.
 */
export function SearchPage() {
  const { section, page, openSection } = useSearchPage()
  const [focus, setFocus] = useState<SearchPlace | null>(null)
  const [isChoosing, setChoosing] = useState(false)
  const stopChoosing = useCallback(() => setChoosing(false), [])

  // Android's back leaves the writing first, then the section, then the tab.
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        if (focus) {
          Keyboard.dismiss()
          setFocus(null)
          return true
        }
        if (section === 'all') return false
        openSection('all')
        return true
      })
      return () => back.remove()
    }, [focus, section, openSection]),
  )

  const switcher = useMemo(() => <SectionSwitcher section={section} onOpen={openSection} />, [section, openSection])
  const quickLead = useMemo(
    () => ({ name: T.section, value: section === 'all' ? null : browseName(section), onOpen: () => setChoosing(true) }),
    [section],
  )
  const typed = page.state.text
  const { submitText } = page.actions
  const overlay = useCallback(
    (scroll: BrowseScrollValues) =>
      focus && <Suggestions place={focus} scroll={scroll} section={section} typed={typed} onPick={submitText} />,
    [focus, section, typed, submitText],
  )

  return (
    <OpenSection.Provider value={openSection}>
      <BrowseView
        key={section}
        section={SEARCH_SECTIONS[section]}
        page={page}
        title={T.title}
        searchPlaceholder={section === 'all' ? T.everywhere : T.searchIn(browseName(section))}
        underSearch={switcher}
        quickLead={quickLead}
        overlay={overlay}
        onSearchFocus={setFocus}
      />
      <SectionSheet isOpen={isChoosing} section={section} onClose={stopChoosing} onOpen={openSection} />
    </OpenSection.Provider>
  )
}
