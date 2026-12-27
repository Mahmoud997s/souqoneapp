import React, { useCallback, useImperativeHandle, useMemo, useState } from 'react'
import { SheetFrame } from '../../../../components/ui/SheetFrame'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import type { BrowseActions } from '../../hooks/useBrowseState'
import type { BrowseState } from '../../model/filters'
import type { BrowseSection, OptionLists } from '../../model/section'
import type { Draft } from './FiltersForm'
import { sheetParts, type SheetView } from './sheetParts'

export interface BrowseSheetsHandle {
  open: (view: SheetView) => void
}

interface BrowseSheetsProps {
  ref: React.Ref<BrowseSheetsHandle>
  section: BrowseSection
  state: BrowseState
  lists: OptionLists
  actions: BrowseActions
}

/**
 * The page's one sheet: all the filters, one of them, or a question before taking them all off. What is chosen in it
 * is drawn here, and the page behind is not drawn again until it takes the choice.
 */
export function BrowseSheets({ ref, section, state, lists, actions }: BrowseSheetsProps) {
  const [isOpen, setOpen] = useState(false)
  // What was open stays drawn while the sheet fades away.
  const [view, setView] = useState<SheetView>({ kind: 'filters' })
  const [draft, setDraft] = useState<Draft>(state)
  const [isLong, setLong] = useState(false)
  const draftLists = section.useOptions(draft.filters)

  const { text, filters, sort } = state
  useImperativeHandle(
    ref,
    () => ({
      open: (next) => {
        setDraft({ filters, sort })
        setView(next)
        setLong(false)
        setOpen(true)
      },
    }),
    [filters, sort],
  )
  const close = useCallback(() => setOpen(false), [])
  // The order of the ads changes nothing in how many there are.
  const asked = useMemo(() => ({ text: text.trim(), filters: draft.filters, sort: null }), [text, draft.filters])

  const { title, body, back, footer } = sheetParts(view, {
    section,
    state,
    lists,
    actions,
    draft,
    draftLists,
    setDraft,
    isLong,
    setLong,
    asked,
    show: setView,
    close,
  })
  return (
    <SheetFrame
      testID="browse-picker"
      isOpen={isOpen}
      title={title}
      closeLabel={T.close}
      onClose={close}
      back={back && { label: T.back, onPress: back }}
      footer={footer}
      isTall
    >
      {/* Another list is not the one that was searched or scrolled. */}
      <React.Fragment key={JSON.stringify(view)}>{body}</React.Fragment>
    </SheetFrame>
  )
}
