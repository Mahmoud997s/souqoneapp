import type { PickItem } from '../../../components/ui/PickSheet'
import { getBrandLogo } from '../../../constants/brandLogos'

/** A brand, model or trim as the server's car catalog names it. */
export interface CatalogEntry {
  id: string
  name: string
  nameAr?: string | null
  slug?: string
}

export interface CatalogQuery {
  data?: CatalogEntry[]
  isError: boolean
  isFetching: boolean
  /** Set where a list read from several places is missing some of them. */
  isPartial?: boolean
  refetch: () => unknown
}

/** The list a catalog row shows; `idOf` is what the form keeps of a chosen entry. */
export const catalogList = ({ data, isError, isFetching, isPartial, refetch }: CatalogQuery, idOf = (entry: CatalogEntry) => entry.id) => ({
  options: (data ?? []).map(
    (entry): PickItem => ({
      id: idOf(entry),
      label: entry.nameAr || entry.name,
      image: (entry.slug && getBrandLogo(entry.slug)) || undefined,
    }),
  ),
  isError,
  isFetching,
  isPartial,
  refetch,
})
