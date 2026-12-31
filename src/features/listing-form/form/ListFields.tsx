import { useMemo, useState } from 'react'
import { SearchableSelectModal } from '../../../components/ui/SearchableSelectModal'
import { buildListingYears } from '../../../utils/listingYear'
import { Tiles } from '../ui/Tiles'
import type { ChoiceProps } from '../ui/ChoiceCards'
import type { Choice } from './types'

type ListProps = Omit<ChoiceProps, 'options'>

interface ShortListProps extends ListProps {
  columns: number
  shown: readonly Choice[]
  all: readonly Choice[]
  moreLabel: string
  title: string
}

/** The likely choices as tiles, and the whole list behind one more. */
function ShortList({ columns, shown, all, moreLabel, title, ...choice }: ShortListProps) {
  const [isOpen, setOpen] = useState(false)
  const rows = useMemo(() => all.map((option) => ({ id: option.value, label: option.label })), [all])
  const extra = all.find((option) => option.value === choice.value && !shown.some((s) => s.value === option.value))

  return (
    <>
      <Tiles
        {...choice}
        columns={columns}
        options={extra ? [...shown, extra] : shown}
        more={{ label: moreLabel, onPress: () => setOpen(true) }}
      />
      {isOpen ? (
        <SearchableSelectModal
          visible
          title={title}
          data={rows}
          selectedValue={choice.value || undefined}
          onClose={() => setOpen(false)}
          onSelect={(option) => option && choice.onSelect(option.id)}
        />
      ) : null}
    </>
  )
}

const RECENT_YEARS = 7

export function YearTiles({ minYear, ...choice }: ListProps & { minYear: number }) {
  const all = buildListingYears(minYear).map((year) => ({ value: String(year), label: String(year) }))
  return <ShortList {...choice} columns={4} shown={all.slice(0, RECENT_YEARS)} all={all} moreLabel="أقدم" title="سنة الصنع" />
}

export function SwatchTiles({ shown, all, title, ...choice }: ListProps & { shown: readonly Choice[]; all: readonly Choice[]; title: string }) {
  return <ShortList {...choice} columns={4} shown={shown} all={all} moreLabel="لون آخر" title={title} />
}
