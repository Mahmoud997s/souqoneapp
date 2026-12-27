/** From one number to another. A side with no number has no limit. */
export type Range = readonly [min: number | null, max: number | null]

/** A governorate or a wilaya, by the server's number for it. */
export interface PlaceRef {
  id: number
  name: string
}

/** How far round the phone the ads near it are. */
export const NEAR_KM = 10

/** A place on the map, to about a kilometre: the exact spot is never kept. */
export interface MapPoint {
  lat: number
  lng: number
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
  serviceType?: string
  /** Any of these. */
  specialties?: readonly string[]
  /** Who gives the service. */
  provider?: string
  /** What an operator does. */
  role?: string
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
  /** How many years an operator has worked. */
  experience?: string
  /** Only a link asks for it. */
  premium?: true
  /** By the clock in Oman. */
  openNow?: true
  /** The service comes to the customer. */
  comesToYou?: true
  /** The operator takes work now. */
  availableNow?: true
  negotiable?: true
  /** Round where the phone is. */
  nearMe?: MapPoint
  governorate?: PlaceRef
  wilaya?: PlaceRef
  price?: Range
  /** What an operator takes for a day. */
  rate?: Range
  year?: Range
  mileage?: Range
}

export type FilterKey = keyof Filters

const RANGE_KEYS = ['price', 'rate', 'year', 'mileage'] as const satisfies readonly FilterKey[]
const PLACE_KEYS = ['governorate', 'wilaya'] as const satisfies readonly FilterKey[]
const TEXT_KEYS = ['partNumber'] as const satisfies readonly FilterKey[]
const MANY_KEYS = ['specialties'] as const satisfies readonly FilterKey[]
const SWITCH_KEYS = ['premium', 'openNow', 'comesToYou', 'availableNow', 'negotiable'] as const satisfies readonly FilterKey[]
export type RangeKey = (typeof RANGE_KEYS)[number]
/** The ranges counted in rials. */
export type MoneyKey = Extract<RangeKey, 'price' | 'rate'>
export type PlaceKey = (typeof PLACE_KEYS)[number]
/** The filters the reader writes. */
export type TextKey = (typeof TEXT_KEYS)[number]
/** The filters that are only on or off. */
export type SwitchKey = (typeof SWITCH_KEYS)[number]
/** The filters set to any number of the section's own words. */
export type ManyKey = (typeof MANY_KEYS)[number]
/** The filters set to one of the section's own words. */
export type ChoiceKey = Exclude<FilterKey, RangeKey | PlaceKey | TextKey | ManyKey | SwitchKey | 'nearMe'>
/** The filters that have a list to choose from. */
export type ListKey = ChoiceKey | ManyKey

export const isRangeKey = (key: FilterKey): key is RangeKey => RANGE_KEYS.some((range) => range === key)
export const isPlaceKey = (key: FilterKey): key is PlaceKey => PLACE_KEYS.some((place) => place === key)
export const isTextKey = (key: FilterKey): key is TextKey => TEXT_KEYS.some((text) => text === key)
export const isManyKey = (key: FilterKey): key is ManyKey => MANY_KEYS.some((many) => many === key)
export const isSwitchKey = (key: FilterKey): key is SwitchKey => SWITCH_KEYS.some((one) => one === key)

/** What the reader asked the page for. */
export interface BrowseState {
  text: string
  filters: Filters
  /** The section's first order when null. */
  sort: string | null
}
