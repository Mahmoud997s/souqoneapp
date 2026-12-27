import React, { memo, useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import type { OptionList, OptionPicture } from '../../model/section'
import { SearchField } from '../header/SearchField'

const SHORT_LIST = 8
/** Drawn before the first scroll. */
const FIRST_ROWS = 14
/** Beside its name a logo is smaller than in its box. */
const LOGO_SHARE = 0.78
const LOGO_ROOM = 44

export interface OptionRow {
  id: string
  label: string
  /** Null keeps the room of a logo, so that the names of a list with logos stand in one line. */
  picture?: OptionPicture | null
  isOn: boolean
  /** It opens another list instead of being the answer. */
  leads?: boolean
  onPress: () => void
}

interface OptionRowsProps extends Pick<OptionList, 'isLoading' | 'retry'> {
  /** What the list is of. */
  name: string
  rows: readonly OptionRow[]
  /** Stands over the others, and leaves while the reader searches. */
  all?: OptionRow
  /** A longer list than this has a search over it. */
  longest?: number
}

/** A list to choose one thing from. */
export function OptionRows({ name, rows, all, longest = SHORT_LIST, isLoading = false, retry }: OptionRowsProps) {
  const [typed, setTyped] = useState('')
  const search = typed.trim().toLowerCase()
  const found = search ? rows.filter(({ label, id }) => `${label} ${id}`.toLowerCase().includes(search)) : rows
  const isLong = rows.length > longest
  const shown = all && !search ? [all, ...found] : found
  return (
    <>
      {isLong && (
        <View style={s.search}>
          <SearchField testID="browse-option-search" look="list" text={typed} placeholder={T.findIn(name)} onChange={setTyped} />
        </View>
      )}
      <FlatList
        data={shown}
        renderItem={renderRow}
        keyExtractor={keyOf}
        initialNumToRender={FIRST_ROWS}
        style={[s.list, isLong && s.longList]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListFooterComponent={<ListNote isLoading={isLoading} retry={retry} nothingFor={search && found.length === 0 ? typed.trim() : null} />}
      />
    </>
  )
}

const keyOf = ({ id }: OptionRow) => id
const renderRow = ({ item }: { item: OptionRow }) => <Row row={item} />

const Row = memo(function Row({ row }: { row: OptionRow }) {
  const { id, label, picture, isOn, leads = false, onPress } = row
  return (
    <Pressable
      testID={`browse-option-${id}`}
      style={({ pressed }) => [s.row, isOn && s.rowOn, pressed && s.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isOn }}
    >
      {picture !== undefined && (
        <View style={s.logo}>
          {picture && (
            <Image
              source={picture.image}
              style={{ width: picture.width * LOGO_SHARE, height: picture.height * LOGO_SHARE }}
              contentFit="contain"
              accessible={false}
            />
          )}
        </View>
      )}
      <Text style={[s.label, isOn && s.labelOn]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
      {isOn ? (
        <Ionicons name="checkmark" size={18} color={Colors.primaryStrong} />
      ) : (
        leads && <Ionicons name="chevron-back" size={16} color={Colors.cardSecondary} />
      )}
    </Pressable>
  )
})

interface ListNoteProps extends Pick<OptionList, 'isLoading' | 'retry'> {
  /** What was searched for and is not in the list. */
  nothingFor: string | null
}

/** Under the list: it is on its way, it did not come, or nothing in it has this name. */
function ListNote({ isLoading, retry, nothingFor }: ListNoteProps) {
  const [isRetrying, setRetrying] = useState(false)
  const again = useCallback(() => {
    setRetrying(true)
    retry?.()
  }, [retry])
  if (isLoading || (retry && isRetrying)) return <ActivityIndicator style={s.note} color={Colors.primaryStrong} testID="browse-options-loading" />
  if (nothingFor !== null) return <Note text={T.noMatch(nothingFor)} />
  if (!retry) return null
  return (
    <View>
      <Note text={T.listFailed} />
      <Pressable testID="browse-options-retry" style={s.retry} onPress={again} accessibilityRole="button">
        <Text style={[s.label, s.labelOn]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.retry}
        </Text>
      </Pressable>
    </View>
  )
}

const Note = ({ text }: { text: string }) => (
  <Text style={[s.note, s.noteText]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
    {text}
  </Text>
)

const s = StyleSheet.create({
  search: { flexDirection: 'row', marginBottom: 8 },
  list: { flexGrow: 0, flexShrink: 1 },
  // The list keeps its height while a search makes it shorter, so the field stays where the finger left it.
  longList: { minHeight: BROWSE.emptyHeight },
  row: {
    minHeight: BROWSE.sheet.option,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  rowOn: { backgroundColor: Colors.cardMintSurface },
  pressed: { opacity: 0.7 },
  logo: { width: LOGO_ROOM, alignItems: 'center' },
  label: { flexShrink: 1, flexGrow: 1, ...Typography.body.bold, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  labelOn: { color: Colors.primaryStrong },
  note: { paddingVertical: 32 },
  noteText: { ...Typography.label.regular, color: Colors.cardSecondary, textAlign: 'center', writingDirection: 'rtl' },
  retry: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
})
