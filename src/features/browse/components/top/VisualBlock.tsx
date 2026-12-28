import React, { memo, useCallback, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { SharedValue } from 'react-native-reanimated'
import { SwipeRow } from '../../../../components/ui/SwipeRow'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import type { Filters, ListKey } from '../../model/filters'
import { isChosen } from '../../model/filterRules'
import { filterName } from '../../model/filterWords'
import type { Option, OptionLists, VisualTab } from '../../model/section'
import { IconTile, LogoTile, NameTile, PhotoTile } from './PictureTile'

const { visual: VISUAL } = BROWSE

interface VisualBlockProps {
  tabs: readonly [VisualTab, ...VisualTab[]]
  lists: OptionLists
  filters: Filters
  glow: SharedValue<number>
  onToggle: (key: ListKey, value: string) => void
  /** Opens the whole list. */
  onShowAll: (key: ListKey) => void
}

/** What each look draws, and the room it takes. */
const TILES = { logo: LogoTile, icon: IconTile, photo: PhotoTile, name: NameTile }

/** Two rows of pictures to choose by, one shown at a time. */
export const VisualBlock = memo(function VisualBlock({ tabs, lists, filters, glow, onToggle, onShowAll }: VisualBlockProps) {
  const [shown, setShown] = useState(tabs[0])
  return (
    <View style={s.block} testID="browse-visual">
      <View style={s.head}>
        <View style={s.tabs} accessibilityRole="tablist">
          {tabs.map((tab) => (
            <Tab key={tab.key} name={titleOf(tab, filters)} isOn={tab === shown} testID={`browse-tab-${tab.key}`} onPress={() => setShown(tab)} />
          ))}
        </View>
        <Pressable
          testID="browse-show-all"
          style={s.all}
          onPress={() => onShowAll(shown.key)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`${T.showAll}، ${titleOf(shown, filters)}`}
        >
          <Text style={s.allText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {T.showAll}
          </Text>
          <Ionicons name="chevron-back" size={14} color={Colors.primaryStrong} />
        </Pressable>
      </View>
      <TileRow tab={shown} lists={lists} filters={filters} glow={glow} onToggle={onToggle} />
    </View>
  )
})

const titleOf = ({ key, title }: VisualTab, filters: Filters) => title ?? filterName(key, filters)

/** The first of a tab's choices, up to its limit, with the one that always ends its row. */
function choicesOf({ key, limit, last }: VisualTab, lists: OptionLists): readonly Option[] {
  const options = lists[key]?.options ?? []
  const end = options.filter(({ value }) => value === last)
  return [...options.filter(({ value }) => value !== last).slice(0, limit && limit - end.length), ...end]
}

function Tab({ name, isOn, testID, onPress }: { name: string; isOn: boolean; testID: string; onPress: () => void }) {
  return (
    <Pressable testID={testID} style={s.tab} onPress={onPress} hitSlop={6} accessibilityRole="tab" accessibilityState={{ selected: isOn }}>
      <Text style={[s.tabText, isOn && s.tabTextOn]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {name}
      </Text>
      {isOn && <View style={s.tabLine} />}
    </Pressable>
  )
}

type TileRowProps = Omit<VisualBlockProps, 'tabs' | 'onShowAll'> & { tab: VisualTab }

function TileRow({ tab, lists, filters, glow, onToggle }: TileRowProps) {
  const { key, look } = tab
  const choose = useCallback((value: string) => onToggle(key, value), [onToggle, key])
  const Tile = TILES[look]
  const { gap, height } = ROOM[look]
  const choices = choicesOf(tab, lists)
  return (
    <SwipeRow
      // Other choices are another row, which opens at its own start.
      key={choices.map(({ value }) => value).join()}
      testID="browse-tiles"
      snapToInterval={look === 'photo' ? VISUAL.photo.width + gap : undefined}
      decelerationRate={look === 'photo' ? 'fast' : 'normal'}
      contentContainerStyle={[s.row, { gap, minHeight: height + 2 * AROUND }]}
    >
      {choices.map((option) => (
        <Tile key={option.value} option={option} isOn={isChosen(filters, key, option.value)} glow={glow} onPress={choose} />
      ))}
    </SwipeRow>
  )
}

/** The rows keep their room while their lists come, so nothing under them moves. */
const AROUND = 2
const { logo: LOGO, photo: PHOTO, name: NAME } = VISUAL
const BOX_ROOM = { gap: LOGO.gap, height: LOGO.box + LOGO.labelGap + VISUAL.label.lineHeight }
const ROOM = { logo: BOX_ROOM, icon: BOX_ROOM, photo: PHOTO, name: NAME }

const s = StyleSheet.create({
  block: { paddingBottom: VISUAL.after },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: VISUAL.headAfter,
    paddingHorizontal: BROWSE.side,
  },
  tabs: { flexDirection: 'row', gap: VISUAL.tabGap },
  tab: { minHeight: 32, justifyContent: 'center' },
  tabText: { ...VISUAL.tab, color: Colors.browseTabRest, writingDirection: 'rtl' },
  tabTextOn: { color: Colors.cardTitle },
  tabLine: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: -2,
    height: VISUAL.tabLine,
    borderRadius: VISUAL.tabLine / 2,
    backgroundColor: Colors.primaryStrong,
  },
  all: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  allText: { ...VISUAL.all, color: Colors.primaryStrong, writingDirection: 'rtl' },
  row: { alignItems: 'flex-start', paddingHorizontal: BROWSE.side, paddingVertical: AROUND },
})
