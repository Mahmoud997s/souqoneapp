import { useState } from 'react'
import { MultiSelectSearchModal } from '../../../components/ui/MultiSelectSearchModal'
import { RowPicker, type RowPickerItem } from '../../../components/ui/RowPicker'
import { SearchableSelectModal, type SelectOption } from '../../../components/ui/SearchableSelectModal'
import { useFieldError } from '../form/context'
import { FieldErrorText, FieldShell } from './FieldShell'

/** One level of a catalog, such as a brand, then its models. */
interface LevelBase {
  key: string
  label: string
  /** The heading over its list. */
  title: string
  columns?: number
  /** The list the server gives for it, mapped to options. */
  list: { options: readonly SelectOption[]; isError: boolean; isFetching: boolean; refetch: () => unknown }
  lead: (option: SelectOption | undefined) => React.ReactNode
  /** Set while the level above is not chosen: the row is closed and says why. */
  waitingFor?: string
}

/** A level holds one choice, or any number of them. */
export type CatalogLevel = LevelBase &
  (
    | { chosen: string; onChoose: (option: SelectOption) => void }
    | { chosen: readonly string[]; onConfirm: (ids: string[]) => void }
  )

/** A list that could not be read is asked for again when its row is pressed. */
function toRow(level: CatalogLevel, open: (key: string) => void): RowPickerItem {
  const { key, label, list, chosen, waitingFor } = level
  const ids = typeof chosen === 'string' ? [chosen] : chosen
  const options = ids.map((id) => list.options.find((item) => item.id === id))
  const option = options[0]
  const isDisabled = Boolean(waitingFor)
  // One choice the list does not know reads as not chosen; among several it keeps its own name.
  const shown = typeof chosen === 'string' ? option?.label : ids.map((id, i) => options[i]?.label ?? id).join('، ')
  // A list still on its way would open as an empty one, which reads as "none exist".
  const isOnItsWay = list.isFetching && list.options.length === 0
  return {
    testID: `pick-${key}`,
    label,
    value: shown,
    placeholder: waitingFor || (list.isError ? 'تعذر التحميل، اضغط للمحاولة' : 'اختر'),
    lead: level.lead(option),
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
      {level ? <LevelList level={level} onClose={() => setOpen(null)} /> : null}
    </FieldShell>
  )
}

function LevelList({ level, onClose }: { level: CatalogLevel; onClose: () => void }) {
  const data = [...level.list.options]
  if ('onConfirm' in level) {
    return (
      <MultiSelectSearchModal
        visible
        title={level.title}
        data={data}
        selectedValues={[...level.chosen]}
        onClose={onClose}
        onConfirm={level.onConfirm}
      />
    )
  }
  return (
    <SearchableSelectModal
      visible
      title={level.title}
      columns={level.columns ?? 1}
      data={data}
      selectedValue={level.chosen || undefined}
      onClose={onClose}
      onSelect={(option) => option && level.onChoose(option)}
    />
  )
}

function NamedError({ name }: { name: string }) {
  return <FieldErrorText name={name} error={useFieldError([name])} />
}
