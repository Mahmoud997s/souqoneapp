import type { DealType } from '../../../constants/options/dealType'
import type { FilterKey, Filters } from './filters'

const RENTAL: DealType = 'RENTAL'
const WANTED: DealType = 'WANTED'

/** A model belongs to its brand, a wilaya to its governorate. */
export const OWNER_OF: Partial<Record<FilterKey, Exclude<FilterKey, 'price'>>> = {
  model: 'brand',
  trim: 'model',
  wilaya: 'governorate',
}
/** Someone who looks for a thing has none to describe. */
const NOT_ASKED_OF_WANTED: readonly FilterKey[] = ['condition', 'mileage', 'warranty']

/** The order the chips stand in. */
const ORDER = [
  'original',
  'deal',
  'partCategory',
  'brand',
  'model',
  'trim',
  'bodyType',
  'busType',
  'equipmentType',
  'condition',
  'price',
  'year',
  'mileage',
  'hours',
  'capacity',
  'governorate',
  'wilaya',
  'transmission',
  'fuel',
  'drive',
  'warranty',
  'vehicleType',
  'partNumber',
  'premium',
] as const satisfies readonly FilterKey[]

export const isRental = ({ deal }: Filters) => deal === RENTAL
export const isWanted = ({ deal }: Filters) => deal === WANTED

/** Whether a filter has nothing to say with the others as they are. The page and the sheet do not show it then. */
export const isLeftOut = (key: FilterKey, filters: Filters) => isWanted(filters) && NOT_ASKED_OF_WANTED.includes(key)

function without(filters: Filters, keys: readonly FilterKey[]): Filters {
  const next = { ...filters }
  for (const key of keys) delete next[key]
  return next
}

/** What goes with a filter when it changes: what belongs to it, and what belongs to that. */
const belongingTo = (key: FilterKey): FilterKey[] =>
  ORDER.filter((other) => OWNER_OF[other] === key).flatMap((other) => [other, ...belongingTo(other)])

/** The filters with one of them changed, and without what no longer goes with it. Nothing for a value takes the filter off. */
export function withFilter<Key extends FilterKey>(filters: Filters, key: Key, value: Filters[Key] | undefined): Filters {
  const next = without(filters, [key, ...belongingTo(key)])
  if (value !== undefined) next[key] = value
  if (key !== 'deal') return next
  // A day's rent and a sale are not one kind of price.
  const crossesRental = isRental(filters) !== isRental(next)
  return without(next, [...(crossesRental ? (['price'] as const) : []), ...(isWanted(next) ? NOT_ASKED_OF_WANTED : [])])
}

/** The filter off when it already has this value, and on it otherwise. */
export function withToggled<Key extends FilterKey>(filters: Filters, key: Key, value: Filters[Key]): Filters {
  return withFilter(filters, key, isSameValue(filters[key], value) ? undefined : value)
}

/** A range is two numbers and a place its number; the server's names are the same in small and capital letters. */
export function isSameValue(a: Filters[FilterKey], b: Filters[FilterKey]): boolean {
  return a === b || (a !== undefined && b !== undefined && valueKey(a) === valueKey(b))
}

function valueKey(value: NonNullable<Filters[FilterKey]>): string {
  if (typeof value !== 'object') return String(value).toLowerCase()
  return 'id' in value ? String(value.id) : value.join('-')
}

/** The filters that are on. */
export const activeKeys = (filters: Filters): FilterKey[] => ORDER.filter((key) => filters[key] !== undefined)
