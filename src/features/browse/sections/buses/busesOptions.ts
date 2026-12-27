import { useMemo } from 'react'
import contract from '../../../../constants/options/options-contract.json'
import { useBusManufacturers } from '../../../../hooks/useBuses'
import type { BusManufacturer } from '../../../../types/bus.types'
import type { Option, OptionLists } from '../../model/section'
import { logoOf } from '../shared/brandLogos'
import { firstOnes, optionsOf, picturedOptions, useServerList } from '../shared/optionLists'

/** The makers people look for most, by the server's names. */
const FIRST_BRANDS = [
  'Toyota',
  'Nissan',
  'Hyundai',
  'Mercedes-Benz',
  'Volvo',
  'King Long',
  'Yutong',
  'Ashok Leyland',
  'Higer',
  'Tata',
] as const
/** The server's word for every maker that is not in its catalog. */
export const OTHER_BRANDS = 'Other'
export const BRANDS_IN_ROW = FIRST_BRANDS.length + 1

/** In the order of the drawing. */
const TYPE_IMAGES = {
  MINI_BUS: require('../../../../../assets/images/browse/bus-mini.webp'),
  MEDIUM_BUS: require('../../../../../assets/images/browse/bus-medium.webp'),
  LARGE_BUS: require('../../../../../assets/images/browse/bus-large.webp'),
  COASTER: require('../../../../../assets/images/browse/bus-coaster.webp'),
  SCHOOL_BUS: require('../../../../../assets/images/browse/bus-school.webp'),
}
/** The page says «باص» where the forms say «حافلة». */
const TYPE_LABELS = { ...contract.labels.busType, MEDIUM_BUS: 'باص وسط', LARGE_BUS: 'باص كبير', SCHOOL_BUS: 'باص مدرسة' }

export const OFFERED_CONDITIONS = ['NEW', 'USED'] as const
const LEAST_SEATS = [10, 15, 25, 30, 45, 50]

const toBrandOptions = (makers: BusManufacturer[]): Option[] => [
  ...firstOnes(makers, FIRST_BRANDS, ({ name }) => name).map(({ name, nameAr }) => ({
    value: name,
    label: nameAr || name,
    picture: logoOf(name.toLowerCase().replaceAll(' ', '-')),
  })),
  { value: OTHER_BRANDS, label: 'أخرى', icon: 'dots-horizontal' },
]

const FIXED: OptionLists = {
  busType: { options: picturedOptions(TYPE_LABELS, TYPE_IMAGES) },
  capacity: { options: LEAST_SEATS.map((seats) => ({ value: String(seats), label: `+${seats} مقعد` })) },
  condition: { options: optionsOf(contract.labels.itemCondition, OFFERED_CONDITIONS) },
  transmission: { options: optionsOf(contract.labels.transmission, contract.transmission) },
  fuel: { options: optionsOf(contract.labels.fuelType, ['DIESEL', 'PETROL', 'HYBRID', 'ELECTRIC']) },
}

/** What each filter of the buses offers. */
export function useBusOptions(): OptionLists {
  const brand = useServerList(useBusManufacturers(), toBrandOptions)
  return useMemo(() => ({ ...FIXED, brand }), [brand])
}
