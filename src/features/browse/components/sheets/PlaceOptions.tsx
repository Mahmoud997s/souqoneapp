import React from 'react'
import { useGovernorates, useWilayas } from '../../../../hooks/useLocations'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import type { PlaceRef } from '../../model/filters'
import { OptionRows, type OptionRow } from './OptionRows'

interface PlaceOptionsProps {
  /** Only this governorate's wilayas, or every governorate. */
  within: PlaceRef | null
  chosen: PlaceRef | undefined
  /** What the chosen one says, when a smaller place in it is chosen too. */
  chosenLabel?: string
  /** Nothing narrows the place. */
  isAll: boolean
  allLabel: string
  /** A place opens a list of its own. */
  leads?: boolean
  onPick: (place: PlaceRef | null) => void
}

/** Oman's governorates, or the wilayas of one, as the server names them. */
export function PlaceOptions({ within, chosen, chosenLabel, isAll, allLabel, leads, onPick }: PlaceOptionsProps) {
  const governorates = useGovernorates()
  const wilayas = useWilayas(within?.id)
  const { data, isLoading, isError, refetch } = within ? wilayas : governorates
  const rows = (data ?? []).map(({ id, nameAr }): OptionRow => ({
    id: String(id),
    label: chosen?.id === id && chosenLabel ? chosenLabel : nameAr,
    isOn: chosen?.id === id,
    leads,
    onPress: () => onPick({ id, name: nameAr }),
  }))
  return (
    <OptionRows
      name={T.place}
      rows={rows}
      all={{ id: 'all', label: allLabel, isOn: isAll, onPress: () => onPick(null) }}
      isLoading={isLoading}
      retry={isError ? () => void refetch() : undefined}
    />
  )
}
