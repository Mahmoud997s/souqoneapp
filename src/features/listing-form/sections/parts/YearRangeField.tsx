import { useMemo } from 'react'
import { buildListingYears } from '../../../../utils/listingYear'
import { joined } from '../../form/summaries'
import { useFormValue, useSetValues } from '../../form/context'
import type { FormValues, SpecRow } from '../../form/types'
import { CatalogRows, type CatalogLevel } from '../../ui/CatalogRows'
import { partValues } from './values'

export function yearRows(values: FormValues): SpecRow[] {
  const { yearFrom, yearTo } = partValues(values)
  const value = joined(yearFrom && `من ${yearFrom}`, yearTo && `إلى ${yearTo}`)
  return value ? [{ label: 'السنوات', value, isWide: true }] : []
}

/** The years of make the part fits, from one to another, each chosen from the whole list. */
export function YearRangeField({ minYear }: { minYear: number }) {
  const yearFrom = useFormValue<string>('yearFrom')
  const yearTo = useFormValue<string>('yearTo')
  const setValues = useSetValues()
  const list = useMemo(() => {
    const options = buildListingYears(minYear).map((year) => ({ id: String(year), label: String(year) }))
    // The years are known here, so there is nothing to wait for or to read again.
    return { options, isError: false, isFetching: false, refetch: () => undefined }
  }, [minYear])

  const level = (key: 'yearFrom' | 'yearTo', label: string, chosen: string): CatalogLevel => ({
    key,
    label,
    title: label,
    list,
    chosen,
    icon: 'cal',
    onChoose: (year) => setValues({ [key]: year }),
  })

  return <CatalogRows levels={[level('yearFrom', 'من سنة', yearFrom), level('yearTo', 'إلى سنة', yearTo)]} errorNames={['yearFrom', 'yearTo']} />
}
