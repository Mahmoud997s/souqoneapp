import React from 'react'
import { SheetFrame } from '../../../components/ui/SheetFrame'
import { BROWSE_TEXTS } from '../../browse/browseTexts'
import { OptionRows } from '../../browse/components/sheets/OptionRows'
import { browseName, type BrowseId } from '../../browse/model/section'
import { SEARCH_ORDER } from '../model/sections'
import { SEARCH_TEXTS as T } from '../searchTexts'

interface SectionSheetProps {
  isOpen: boolean
  section: BrowseId
  onClose: () => void
  onOpen: (section: BrowseId) => void
}

/** Where to search, from the quick filters, once the switcher has scrolled away. */
export function SectionSheet({ isOpen, section, onClose, onOpen }: SectionSheetProps) {
  const rows = SEARCH_ORDER.map((id) => ({
    id,
    label: browseName(id),
    isOn: id === section,
    onPress: () => {
      onClose()
      onOpen(id)
    },
  }))
  return (
    <SheetFrame testID="search-section-sheet" isOpen={isOpen} title={T.section} closeLabel={BROWSE_TEXTS.close} onClose={onClose}>
      <OptionRows name={T.section} rows={rows} />
    </SheetFrame>
  )
}
