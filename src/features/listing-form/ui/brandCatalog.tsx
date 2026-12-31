import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import type { SelectOption } from '../../../components/ui/SearchableSelectModal'
import { getBrandLogo } from '../../../constants/brandLogos'
import { Colors } from '../../../constants/colors'

/** A brand, model or trim as the server's car catalog names it. */
export interface CatalogEntry {
  id: string
  name: string
  nameAr?: string | null
  slug?: string
}

interface CatalogQuery {
  data?: CatalogEntry[]
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

/** The list a catalog row shows; `idOf` is what the form keeps of a chosen entry. */
export const catalogList = ({ data, isError, isFetching, refetch }: CatalogQuery, idOf = (entry: CatalogEntry) => entry.id) => ({
  options: (data ?? []).map(
    (entry): SelectOption => ({
      id: idOf(entry),
      label: entry.nameAr || entry.name,
      image: (entry.slug && getBrandLogo(entry.slug)) || undefined,
      entry,
    }),
  ),
  isError,
  isFetching,
  refetch,
})

/** The picture before a catalog row: the brand's mark where there is one. */
export const catalogLead = (option: SelectOption | undefined) =>
  option?.image ? (
    <Image source={option.image} style={{ width: 30, height: 26 }} contentFit="contain" />
  ) : (
    <Ionicons name="car-sport-outline" size={20} color={Colors.primaryStrong} />
  )
