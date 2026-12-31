import { useState } from 'react'
import { Image, StyleSheet } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { PickSheet, type PickItem } from '../../../components/ui/PickSheet'
import { RowPicker, type RowPickerItem } from '../../../components/ui/RowPicker'
import { Colors } from '../../../constants/colors'
import { useFieldError } from '../form/context'
import type { IconName } from '../form/types'
import { FieldErrorText, FieldShell } from './FieldShell'

/** One level of a catalog, such as a brand, then its models. */
export interface CatalogLevel {
  key: string
  label: string
  /** The heading over its list. */
  title: string
  columns?: number
  /** The list the server gives for it, mapped to choices. */
  list: { options: readonly PickItem[]; isError: boolean; isFetching: boolean; refetch: () => unknown }
  chosen: string
  /** Stands in the row for a choice without a picture. */
  icon: IconName
  /** Set while the level above is not chosen: the row is closed and says why. */
  waitingFor?: string
  onChoose: (id: string) => void
}

/** A list that could not be read is asked for again when its row is pressed. */
function toRow(level: CatalogLevel, open: (key: string) => void): RowPickerItem {
  const { key, label, list, chosen, waitingFor } = level
  const option = list.options.find((item) => item.id === chosen)
  const isDisabled = Boolean(waitingFor)
  // A list still on its way would open as an empty one, which reads as "none exist".
  const isOnItsWay = list.isFetching && list.options.length === 0
  return {
    testID: `pick-${key}`,
    label,
    value: option?.label,
    placeholder: waitingFor || (list.isError ? 'تعذر التحميل، اضغط للمحاولة' : 'اختر'),
    lead: option?.image ? (
      <Image source={option.image} style={s.logo} resizeMode="contain" />
    ) : (
      <FormIcon name={level.icon} color={Colors.primaryStrong} />
    ),
    onPress: () => (list.isError ? void list.refetch() : open(key)),
    isDisabled: isDisabled || isOnItsWay,
    isLoading: !isDisabled && list.isFetching,
  }
}

interface CatalogRowsProps {
  levels: readonly CatalogLevel[]
  /** The values whose errors show under the rows; the first is where the form scrolls to. */
  errorNames: readonly string[]
}

export function CatalogRows({ levels, errorNames }: CatalogRowsProps) {
  const hasError = Boolean(useFieldError(errorNames))
  const [open, setOpen] = useState<string | null>(null)
  const level = levels.find((item) => item.key === open)

  return (
    <FieldShell name="catalog">
      <RowPicker rows={levels.map((item) => toRow(item, setOpen))} hasError={hasError} />
      {errorNames.map((name) => (
        <NamedError key={name} name={name} />
      ))}
      <PickSheet
        testID="catalog"
        isOpen={Boolean(level)}
        title={level?.title ?? ''}
        columns={level?.columns ?? 1}
        items={level?.list.options ?? []}
        selected={level?.chosen || undefined}
        searchPlaceholder="ابحث هنا..."
        onClose={() => setOpen(null)}
        onPick={(id) => level?.onChoose(id)}
      />
    </FieldShell>
  )
}

const s = StyleSheet.create({
  logo: { width: 30, height: 26 },
})

function NamedError({ name }: { name: string }) {
  return <FieldErrorText name={name} error={useFieldError([name])} />
}
