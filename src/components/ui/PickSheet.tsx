import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View, type ImageSourcePropType } from 'react-native'
import { FormIcon, type FormIconName } from './FormIcon'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { FormTypography, InputTypography, Typography } from '../../constants/typography'
import { matchesArabicQuery } from '../../utils/arabicNormalize'
import { SheetFrame } from './SheetFrame'

export interface PickItem {
  id: string
  label: string
  image?: ImageSourcePropType
  icon?: FormIconName
}

interface PickSheetProps {
  testID: string
  isOpen: boolean
  title: string
  items: readonly PickItem[]
  /** A list here lets any number be chosen: a press takes one in or out and the sheet stays. */
  selected?: string | readonly string[]
  onPick: (id: string) => void
  onClose: () => void
  /** More than one draws the choices as tiles, each with its picture over its name. */
  columns?: number
  /** Shows a box that narrows the list by what is typed. */
  searchPlaceholder?: string
  isLoading?: boolean
  /** Stays under the choices. */
  footer?: React.ReactNode
  /** iOS: once the sheet has gone. */
  onDismissed?: () => void
}

/** A sheet of choices: of one, a press takes it and closes the sheet. */
export function PickSheet(props: PickSheetProps) {
  const { testID, isOpen, title, items, onClose, columns = 1, searchPlaceholder, footer, onDismissed } = props
  const [query, setQuery] = useState('')
  // A sheet that moves on to another list starts that list unsearched.
  useEffect(() => setQuery(''), [isOpen, title])
  const shown = useMemo(
    () => (query.trim() ? items.filter((item) => matchesArabicQuery(item.label, query)) : items),
    [items, query],
  )

  return (
    <SheetFrame
      testID={testID}
      isOpen={isOpen}
      title={title}
      closeLabel="إغلاق"
      onClose={onClose}
      onDismissed={onDismissed}
      isTall
      isForm
      hasField={Boolean(searchPlaceholder)}
      footer={footer}
    >
      {searchPlaceholder ? <Search placeholder={searchPlaceholder} value={query} onChange={setQuery} /> : null}
      <Choices {...props} items={shown} columns={columns} />
    </SheetFrame>
  )
}

function Search({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (text: string) => void }) {
  return (
    <View style={s.search}>
      <FormIcon name="search" size={18} color={Colors.formIconRest} />
      <TextInput
        testID="pick-search"
        accessibilityLabel={placeholder}
        style={s.searchInput}
        placeholder={placeholder}
        placeholderTextColor={Colors.formPlaceholder}
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
      />
    </View>
  )
}

function Choices({ items, columns = 1, selected, isLoading, onPick, onClose }: PickSheetProps) {
  const isGrid = columns > 1
  const isMany = typeof selected === 'object'
  // Closed first, so that a pick may open the sheet again on the next list.
  const choose = (id: string) => {
    if (!isMany) onClose()
    onPick(id)
  }
  return (
    <FlatList
      key={columns}
      numColumns={columns}
      data={items}
      keyExtractor={(item) => item.id}
      style={[s.list, !isGrid && s.box]}
      columnWrapperStyle={isGrid ? s.gridRow : undefined}
      contentContainerStyle={isGrid ? s.grid : undefined}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={
        isLoading ? <ActivityIndicator style={s.empty} color={Colors.primary} /> : <Text style={[s.empty, s.emptyWord]}>لم يتم العثور على نتائج</Text>
      }
      renderItem={({ item, index }) => {
        const isOn = isMany ? selected.includes(item.id) : item.id === selected
        return (
          <Pressable
            testID={`option-${item.id}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
            onPress={() => choose(item.id)}
            style={isGrid ? [s.tile, { maxWidth: `${100 / columns}%` }, isOn && s.tileOn] : [s.row, index > 0 && s.rowLine]}
          >
            {item.image ? <Image source={item.image} style={s.image} resizeMode="contain" /> : null}
            {item.icon ? <FormIcon name={item.icon} color={Colors.cardTitle} /> : null}
            <Text style={[isGrid ? s.tileWord : s.word, isOn && s.wordOn]} numberOfLines={2}>
              {item.label}
            </Text>
            {item.icon ? <FormIcon name="next" size={18} color={Colors.cardTitle} /> : null}
            {isOn && !isGrid ? <FormIcon name="check" size={18} stroke={2.6} color={Colors.primaryStrong} /> : null}
          </Pressable>
        )
      }}
    />
  )
}

const s = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    marginBottom: Spacing.space3,
    borderRadius: 26,
    borderWidth: 1.3,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  searchInput: { flex: 1, ...InputTypography.body.regular, color: Colors.cardTitle, textAlign: 'right', writingDirection: 'rtl' },
  list: { flexGrow: 0, flexShrink: 1 },
  box: { borderRadius: 20, borderWidth: 1, borderColor: Colors.homeEdge, backgroundColor: Colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3, minHeight: 52, paddingHorizontal: Spacing.space4 },
  rowLine: { borderTopWidth: 1, borderTopColor: Colors.cardDivider },
  word: { flex: 1, ...Typography.body.bold, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  wordOn: { ...Typography.body.heavy, color: Colors.primaryStrong },
  grid: { gap: Spacing.space2 },
  gridRow: { gap: Spacing.space2 },
  tile: {
    flex: 1,
    minHeight: 86,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space1,
    padding: Spacing.space1,
    borderRadius: 18,
    borderWidth: 1.3,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  tileOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.formTint },
  tileWord: { ...FormTypography.brand.bold, color: Colors.cardTitle, textAlign: 'center' },
  image: { width: 52, height: 34 },
  empty: { paddingVertical: Spacing.space8 },
  emptyWord: { ...Typography.body.regular, color: Colors.cardSecondary, textAlign: 'center' },
})
