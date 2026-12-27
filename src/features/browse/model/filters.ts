/** From one number to another. A side with no number has no limit. */
export type Range = readonly [min: number | null, max: number | null]

/** A governorate or a wilaya, by the server's number for it. */
export interface PlaceRef {
  id: number
  name: string
}

/** Everything a section can be filtered by. What a choice holds is the server's own word or number for it. */
export interface Filters {
  deal?: string
  brand?: string
  model?: string
  trim?: string
  bodyType?: string
  busType?: string
  equipmentType?: string
  partCategory?: string
  /** Of the maker, or of another. */
  original?: string
  condition?: string
  transmission?: string
  fuel?: string
  drive?: string
  warranty?: string
  /** The kind of vehicle a part is for. */
  vehicleType?: string
  /** The maker's number on a part, as the reader writes it. */
  partNumber?: string
  /** At least this many seats. */
  capacity?: string
  /** Worked fewer hours than this. */
  hours?: string
  /** Only a link asks for it. */
  premium?: true
  governorate?: PlaceRef
  wilaya?: PlaceRef
  price?: Range
  year?: Range
  mileage?: Range
}

export type FilterKey = keyof Filters

const RANGE_KEYS = ['price', 'year', 'mileage'] as const satisfies readonly FilterKey[]
const PLACE_KEYS = ['governorate', 'wilaya'] as const satisfies readonly FilterKey[]
const TEXT_KEYS = ['partNumber'] as const satisfies readonly FilterKey[]
const SWITCH_KEYS = ['premium'] as const satisfies readonly FilterKey[]
export type RangeKey = (typeof RANGE_KEYS)[number]
export type PlaceKey = (typeof PLACE_KEYS)[number]
/** The filters the reader writes. */
export type TextKey = (typeof TEXT_KEYS)[number]
/** The filters that are only on or off. */
export type SwitchKey = (typeof SWITCH_KEYS)[number]
/** The filters set to one of the section's own words. */
export type ChoiceKey = Exclude<FilterKey, RangeKey | PlaceKey | TextKey | SwitchKey>

export const isRangeKey = (key: FilterKey): key is RangeKey => RANGE_KEYS.some((range) => range === key)
export const isPlaceKey = (key: FilterKey): key is PlaceKey => PLACE_KEYS.some((place) => place === key)
export const isTextKey = (key: FilterKey): key is TextKey => TEXT_KEYS.some((text) => text === key)
export const isSwitchKey = (key: FilterKey): key is SwitchKey => SWITCH_KEYS.some((one) => one === key)

/** What the reader asked the page for. */
export interface BrowseState {
  text: string
  filters: Filters
  /** The section's first order when null. */
  sort: string | null
}
