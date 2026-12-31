import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { PickSheet } from '../../../components/ui/PickSheet'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { buildListingYears } from '../../../utils/listingYear'
import { Tiles } from '../ui/Tiles'
import type { ChoiceProps } from '../ui/ChoiceButton'
import type { Choice } from './types'

type ListProps = Omit<ChoiceProps, 'options'>

/** The whole list behind a short one. */
function useWholeList(all: readonly Choice[], title: string, choice: ListProps) {
  const [isOpen, setOpen] = useState(false)
  const items = useMemo(() => all.map((option) => ({ id: option.value, label: option.label })), [all])
  const sheet = (
    <PickSheet
      testID={`list-${choice.name}`}
      isOpen={isOpen}
      title={title}
      items={items}
      selected={choice.value}
      searchPlaceholder="ابحث هنا..."
      onClose={() => setOpen(false)}
      onPick={choice.onSelect}
    />
  )
  return { open: () => setOpen(true), sheet }
}

/** The chosen one that the short list doesn't hold, so it is seen beside them. */
const beyond = (shown: readonly Choice[], all: readonly Choice[], value: string) =>
  all.find((option) => option.value === value && !shown.some((other) => other.value === value))

const RECENT_YEARS = 7

export function YearTiles({ minYear, ...choice }: ListProps & { minYear: number }) {
  const all = useMemo(() => buildListingYears(minYear).map((year) => ({ value: String(year), label: String(year) })), [minYear])
  const shown = all.slice(0, RECENT_YEARS)
  const extra = beyond(shown, all, choice.value)
  const list = useWholeList(all, 'سنة الصنع', choice)
  return (
    <>
      <Tiles {...choice} columns={4} options={extra ? [...shown, extra] : shown} more={{ label: 'أقدم', onPress: list.open }} />
      {list.sheet}
    </>
  )
}

const SWATCH_COLUMNS = 6

export function SwatchTiles({ shown, all, title, ...choice }: ListProps & { shown: readonly Choice[]; all: readonly Choice[]; title: string }) {
  const extra = beyond(shown, all, choice.value)
  const list = useWholeList(all, title, choice)
  return (
    <View>
      <Tiles {...choice} columns={SWATCH_COLUMNS} options={extra ? [...shown, extra] : shown} />
      <Pressable testID={`more-${choice.name}`} accessibilityRole="button" onPress={list.open} style={s.more}>
        <Text style={s.moreWord}>ألوان أكثر</Text>
      </Pressable>
      {list.sheet}
    </View>
  )
}

const s = StyleSheet.create({
  more: { minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  moreWord: { ...Typography.small.bold, color: Colors.primaryStrong },
})
