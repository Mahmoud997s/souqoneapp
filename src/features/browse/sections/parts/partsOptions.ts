import { useMemo } from 'react'
import type { CarBrand } from '../../../../api/cars'
import { getDealTypeOptions } from '../../../../constants/options/dealType'
import contract from '../../../../constants/options/options-contract.json'
import { useBrands } from '../../../../hooks/useCars'
import type { Option, OptionLists } from '../../model/section'
import { logoOf } from '../shared/brandLogos'
import { firstOnes, iconedOptions, optionsOf, useServerList } from '../shared/optionLists'

/** The brands people look for parts of most, by the server's names. */
const FIRST_BRANDS = ['toyota', 'nissan', 'hyundai', 'lexus', 'kia', 'mercedes-benz', 'honda'] as const
/** The server's word for a part that fits every brand. */
export const EVERY_BRAND = 'all'
export const BRANDS_IN_ROW = 9

/** In the order of the drawing. */
const CATEGORY_ICONS = {
  ENGINE: 'engine',
  BODY: 'car-door',
  ELECTRICAL: 'flash',
  SUSPENSION: 'car-lifted-pickup',
  BRAKES: 'disc',
  INTERIOR: 'car-seat',
  TIRES: 'tire',
  BATTERIES: 'car-battery',
  OILS: 'oil',
  ACCESSORIES: 'star-four-points',
  OTHER: 'dots-horizontal',
} as const

const toBrandOptions = (brands: CarBrand[]): Option[] => [
  ...firstOnes(brands, FIRST_BRANDS, ({ slug }) => slug).map(({ slug, name, nameAr }) => ({
    value: name,
    label: nameAr || name,
    picture: logoOf(slug),
  })),
  { value: EVERY_BRAND, label: 'كل الماركات', icon: 'view-grid' },
]

/** A filter that the server knows as yes or no. */
const yesOrNo = (yes: string, no: string) => ({ options: optionsOf({ true: yes, false: no }, ['true', 'false']) })

const FIXED: OptionLists = {
  deal: { options: getDealTypeOptions('parts') },
  original: yesOrNo('أصلي وكالة', 'تجاري معتمد'),
  partCategory: { options: iconedOptions(contract.labels.partCategory, CATEGORY_ICONS) },
  condition: { options: optionsOf(contract.labels.partCondition, contract.partCondition) },
  warranty: yesOrNo('فيه ضمان', 'بلا ضمان'),
  vehicleType: { options: optionsOf(contract.labels.compatibleVehicleTypes, contract.compatibleVehicleTypes) },
}

/** What each filter of the parts offers. The brands are the cars' own. */
export function usePartOptions(): OptionLists {
  const brand = useServerList(useBrands(), toBrandOptions)
  return useMemo(() => ({ ...FIXED, brand }), [brand])
}
