import { useMemo } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { CarBrand } from '../../../../api/cars'
import { getBrandLogo } from '../../../../constants/brandLogos'
import { BODY_TYPES, CONDITION_TYPES, DRIVE_TYPES, FUEL_TYPES, TRANSMISSION_TYPES } from '../../../../constants/cars'
import { HOME_BRANDS } from '../../../../constants/homeBrands'
import { useBrands, useCarModels, useCarTrims } from '../../../../hooks/useCars'
import type { Filters } from '../../model/filters'
import type { Option, OptionList, OptionLists, OptionPicture } from '../../model/section'

/** In the order the page offers them. */
export const OFFERED_CONDITIONS = ['NEW', 'LIKE_NEW', 'USED'] as const

/** The brands people look for most, by the server's names. They come first in the list, and stand in the row of logos. */
export const FIRST_BRANDS = [
  'toyota',
  'hyundai',
  'mg',
  'isuzu',
  'kia',
  'lexus',
  'nissan',
  'mitsubishi',
  'ford',
  'chevrolet',
  'mercedes-benz',
  'bmw',
] as const

const BODY = { width: 74, height: 49 }
/** The drawing calls an SUV by its Arabic name alone. */
const BODY_LOOKS: Record<string, { image: number; label?: string }> = {
  SEDAN: { image: require('../../../../../assets/images/browse/body-sedan.webp') },
  SUV: { image: require('../../../../../assets/images/browse/body-suv.webp'), label: 'دفع رباعي' },
  HATCHBACK: { image: require('../../../../../assets/images/browse/body-hatchback.webp') },
  TRUCK: { image: require('../../../../../assets/images/browse/body-pickup.webp') },
  COUPE: { image: require('../../../../../assets/images/browse/body-coupe.webp') },
  VAN: { image: require('../../../../../assets/images/browse/body-van.webp') },
  WAGON: { image: require('../../../../../assets/images/browse/body-wagon.webp') },
}
const BODIES: Option[] = Object.entries(BODY_LOOKS).flatMap(([value, { image, label }]) => {
  const type = BODY_TYPES.find((body) => body.value === value)
  return type ? [{ value, label: label ?? type.label, picture: { ...BODY, image } }] : []
})
const CONDITIONS: Option[] = OFFERED_CONDITIONS.flatMap((value) => CONDITION_TYPES.filter((type) => type.value === value))

/** Most logo files keep a clear margin round the logo, so they are drawn larger than it. */
const LOGO = { width: 46, height: 34 }
const LOGO_SIZES = new Map(HOME_BRANDS.map((logo) => [logo.slug, logo]))
const MARGIN_SIZES: Record<string, { width: number; height: number }> = { mg: { width: 52, height: 38 } }
function logoOf(slug: string): OptionPicture | undefined {
  const drawn = LOGO_SIZES.get(slug)
  if (drawn) return drawn
  const image = getBrandLogo(slug)
  return image === null ? undefined : { ...(MARGIN_SIZES[slug] ?? LOGO), image }
}

/** The brands people look for first, then the rest as the server orders them. */
function brandsInOrder(brands: readonly CarBrand[]): CarBrand[] {
  const bySlug = new Map(brands.map((brand) => [brand.slug, brand]))
  const first = FIRST_BRANDS.flatMap((slug) => bySlug.get(slug) ?? [])
  return [...first, ...brands.filter((brand) => !first.includes(brand))]
}

interface Named {
  name: string
  nameAr: string | null
}
/** The server filters by the English name, and the page says the Arabic one. */
const optionOf = ({ name, nameAr }: Named): Option => ({ value: name, label: nameAr || name })

const toBrandOptions = (brands: CarBrand[]): Option[] =>
  brandsInOrder(brands).map((brand) => ({ ...optionOf(brand), picture: logoOf(brand.slug) }))
const toOptions = (items: Named[]): Option[] => items.map(optionOf)

function useServerList<Item>(query: UseQueryResult<Item[]>, toList: (items: Item[]) => Option[]): OptionList {
  const { data, isLoading, isError, refetch } = query
  return useMemo(
    () => ({ options: data ? toList(data) : [], isLoading, retry: isError ? () => void refetch() : undefined }),
    [data, isLoading, isError, refetch, toList],
  )
}

const idOf = (items: readonly (Named & { id: string })[] | undefined, name: string | undefined) =>
  (name && items?.find((item) => item.name.toLowerCase() === name.toLowerCase())?.id) || ''

/** The lists that stand in the app, in the words of the form that adds a car. */
const FIXED: OptionLists = {
  bodyType: { options: BODIES },
  condition: { options: CONDITIONS },
  transmission: { options: TRANSMISSION_TYPES },
  fuel: { options: FUEL_TYPES },
  drive: { options: DRIVE_TYPES },
}

/** What each filter of the cars offers. The models follow the chosen brand, and the trims the chosen model. */
export function useCarOptions(filters: Filters): OptionLists {
  const brands = useBrands()
  const models = useCarModels(idOf(brands.data, filters.brand))
  const trims = useCarTrims(idOf(models.data, filters.model))
  const brand = useServerList(brands, toBrandOptions)
  const model = useServerList(models, toOptions)
  const trim = useServerList(trims, toOptions)
  return useMemo(() => ({ ...FIXED, brand, model, trim }), [brand, model, trim])
}
