import { useState } from 'react'
import { RowPicker, type RowPickerItem } from '../../../components/ui/RowPicker'
import { SearchableSelectModal, type SelectOption } from '../../../components/ui/SearchableSelectModal'
import { useFieldError } from '../form/context'
import { FieldErrorText, FieldShell } from './FieldShell'

/** One level of a catalog, such as a brand, then its models. */
export interface CatalogLevel {
  key: string
  label: string
  /** The heading over its list. */
  title: string
  columns?: number
  /** The list the server gives for it, mapped to options. */
  list: { options: readonly SelectOption[]; isError: boolean; isFetching: boolean; refetch: () => unknown }
  chosen: string
  lead: (option: SelectOption | undefined) => React.ReactNode
  /** Set while the level above is not chosen: the row is closed and says why. */
  waitingFor?: string
  onChoose: (option: SelectOption) => void
}

/** A list that could not be read is asked for again when its row is pressed. */
function toRow(level: CatalogLevel, open: (key: string) => void): RowPickerItem {
  const { key, label, list, chosen, waitingFor } = level
  const option = list.options.find((item) => item.id === chosen)
  const isDisabled = Boolean(waitingFor)
  return {
    testID: `pick-${key}`,
    label,
    value: option?.label,
    placeholder: waitingFor || (list.isError ? 'تعذر التحميل، اضغط للمحاولة' : 'اختر'),
    lead: level.lead(option),
    onPress: () => (list.isError ? void list.refetch() : open(key)),
    isDisabled,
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
      {level ? (
        <SearchableSelectModal
          visible
          title={level.title}
          columns={level.columns ?? 1}
          data={[...level.list.options]}
          selectedValue={level.chosen || undefined}
          onClose={() => setOpen(null)}
          onSelect={(option) => option && level.onChoose(option)}
        />
      ) : null}
    </FieldShell>
  )
}

function NamedError({ name }: { name: string }) {
  return <FieldErrorText name={name} error={useFieldError([name])} />
}
