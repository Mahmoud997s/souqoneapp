import type { DealType } from '../../../constants/options/dealType'
import { isManyKey, type FilterKey, type Filters, type ListKey } from './filters'

const RENTAL: DealType = 'RENTAL'
const WANTED: DealType = 'WANTED'

/** What cannot be chosen before something else is: a model before its brand, a wilaya before its governorate. */
export const OWNER_OF: Partial<Record<FilterKey, Exclude<FilterKey, 'price'>>> = {
  model: 'brand',
  trim: 'model',
  wilaya: 'governorate',
}
/** What goes when another filter changes. The specialties can be chosen before the service, and still are its own. */
const BELONGS_TO: typeof OWNER_OF = { ...OWNER_OF, specialties: 'serviceType' }
/** Where the phone is and a governorate are two answers to one question. */
const IN_PLACE_OF: Partial<Record<FilterKey, FilterKey>> = { nearMe: 'governorate', governorate: 'nearMe' }
/** Someone who looks for a thing has none to describe. */
const NOT_ASKED_OF_WANTED: readonly FilterKey[] = ['condition', 'mileage', 'warranty']

/** The order the chips stand in. */
const ORDER = [
  'original',
  'deal',
  'role',
  'provider',
  'serviceType',
  'specialties',
  'partCategory',
  'brand',
  'model',
  'trim',
  'bodyType',
  'busType',
  'equipmentType',
  'condition',
  'experience',
  'price',
  'rate',
  'year',
  'mileage',
  'hours',
  'capacity',
  'nearMe',
  'governorate',
  'wilaya',
  'openNow',
  'comesToYou',
  'availableNow',
  'negotiable',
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
  ORDER.filter((other) => BELONGS_TO[other] === key).flatMap((other) => [other, ...belongingTo(other)])

/** The filters with one of them changed, and without what no longer goes with it. Nothing for a value takes the filter off. */
export function withFilter<Key extends FilterKey>(filters: Filters, key: Key, value: Filters[Key] | undefined): Filters {
  const other = IN_PLACE_OF[key]
  const next = without(filters, [key, ...(other ? [other] : [])].flatMap((gone) => [gone, ...belongingTo(gone)]))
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

/** Whether this is chosen from a filter's list. */
export const isChosen = (filters: Filters, key: ListKey, value: string): boolean =>
  isManyKey(key) ? (filters[key]?.includes(value) ?? false) : isSameValue(filters[key], value)

/** One answer from a filter's list on, or off when it is on already. A filter with many answers keeps its others. */
export function withAnswer(filters: Filters, key: ListKey, value: string): Filters {
  if (!isManyKey(key)) return withToggled(filters, key, value)
  const others = filters[key]?.filter((chosen) => chosen !== value) ?? []
  const next = isChosen(filters, key, value) ? others : [...others, value]
  return withFilter(filters, key, next.length > 0 ? next : undefined)
}

/** A range is two numbers and a place its number; the server's names are the same in small and capital letters. */
export function isSameValue(a: Filters[FilterKey], b: Filters[FilterKey]): boolean {
  return a === b || (a !== undefined && b !== undefined && valueKey(a) === valueKey(b))
}

function valueKey(value: NonNullable<Filters[FilterKey]>): string {
  if (typeof value !== 'object') return String(value).toLowerCase()
  if ('id' in value) return String(value.id)
  return 'lat' in value ? `${value.lat},${value.lng}` : value.join('-')
}

/** The filters that are on. */
export const activeKeys = (filters: Filters): FilterKey[] => ORDER.filter((key) => filters[key] !== undefined)
