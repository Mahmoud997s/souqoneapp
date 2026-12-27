import React from 'react'
import { StyleSheet, View } from 'react-native'
import { StateButton } from '../../../../components/states/StateButton'
import { countAr } from '../../../../utils/countAr'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { useDraftCount } from '../../hooks/useDraftCount'
import type { BrowseState } from '../../model/filters'
import type { BrowseSection } from '../../model/section'

interface FiltersFootProps {
  section: BrowseSection
  /** What the page would ask for with the filters as they are in the sheet. Keep it the same object while they are. */
  asked: BrowseState
  onWipe: () => void
  onShow: () => void
}

/** Takes the filters off, or shows what they find. The button says how many ads that is, once the server has said so. */
export function FiltersFoot({ section, asked, onWipe, onShow }: FiltersFootProps) {
  const count = useDraftCount(section, asked)
  return (
    <View style={s.foot}>
      <StateButton testID="browse-wipe" look="soft" label={T.wipe} icon="refresh" onPress={onWipe} />
      <View style={s.show}>
        <StateButton testID="browse-show" label={showLabel(count, section)} onPress={onShow} />
      </View>
    </View>
  )
}

function showLabel(count: number | null, { countWords }: BrowseSection): string {
  if (count === null) return T.show
  return count === 0 ? T.noResults : T.showCount(countAr(count, countWords))
}

const s = StyleSheet.create({ foot: { flexDirection: 'row', gap: 8 }, show: { flexGrow: 2, flexDirection: 'row' } })
