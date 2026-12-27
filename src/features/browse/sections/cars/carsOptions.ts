import { useMemo } from 'react'
import type { CarBrand } from '../../../../api/cars'
import { DRIVE_TYPES, FUEL_TYPES, TRANSMISSION_TYPES } from '../../../../constants/cars'
import contract from '../../../../constants/options/options-contract.json'
import { useBrands, useCarModels, useCarTrims } from '../../../../hooks/useCars'
import type { Filters } from '../../model/filters'
import type { Option, OptionLists } from '../../model/section'
import { logoOf } from '../shared/brandLogos'
import { firstOnes, optionsOf, picturedOptions, useServerList } from '../shared/optionLists'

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

/** In the order of the drawing. */
const BODY_IMAGES = {
  SEDAN: require('../../../../../assets/images/browse/body-sedan.webp'),
  SUV: require('../../../../../assets/images/browse/body-suv.webp'),
  HATCHBACK: require('../../../../../assets/images/browse/body-hatchback.webp'),
  TRUCK: require('../../../../../assets/images/browse/body-pickup.webp'),
  COUPE: require('../../../../../assets/images/browse/body-coupe.webp'),
  VAN: require('../../../../../assets/images/browse/body-van.webp'),
  WAGON: require('../../../../../assets/images/browse/body-wagon.webp'),
}
/** The page calls an SUV by its Arabic name alone. */
const BODY_LABELS = { ...contract.labels.bodyType, SUV: 'دفع رباعي' }

interface Named {
  name: string
  nameAr: string | null
}
/** The server filters by the English name, and the page says the Arabic one. */
const optionOf = ({ name, nameAr }: Named): Option => ({ value: name, label: nameAr || name })

const toBrandOptions = (brands: CarBrand[]): Option[] =>
  firstOnes(brands, FIRST_BRANDS, ({ slug }) => slug).map((brand) => ({ ...optionOf(brand), picture: logoOf(brand.slug) }))
const toOptions = (items: Named[]): Option[] => items.map(optionOf)

const idOf = (items: readonly (Named & { id: string })[] | undefined, name: string | undefined) =>
  (name && items?.find((item) => item.name.toLowerCase() === name.toLowerCase())?.id) || ''

/** The lists that stand in the app, in the words of the form that adds a car. */
const FIXED: OptionLists = {
  bodyType: { options: picturedOptions(BODY_LABELS, BODY_IMAGES) },
  condition: { options: optionsOf(contract.labels.itemCondition, OFFERED_CONDITIONS) },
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
