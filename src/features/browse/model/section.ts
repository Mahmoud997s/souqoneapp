import type { MaterialCommunityIcons } from '@expo/vector-icons'
import type { useLocalSearchParams } from 'expo-router'
import type { SectionId } from '../../../constants/sectionNames'
import type { CountWords } from '../../../utils/countAr'
import type { ListRequest } from '../api/listRequest'
import type { BrowseState, ChoiceKey, FilterKey, Filters, PlaceKey, Range, RangeKey, SwitchKey } from './filters'

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name']
export type RouteParams = ReturnType<typeof useLocalSearchParams>

/** A brand's logo, or a car's picture. */
export interface OptionPicture {
  image: number
  width: number
  height: number
}

/** One thing to choose, as the server names it and as the page says it. */
export interface Option {
  value: string
  label: string
  picture?: OptionPicture
  /** Stands in the box of a choice that is no brand. Any other one with no picture shows its first letters. */
  icon?: IconName
}

/** What a filter can be set to. Some lists stand in the app, and some are read from the server. */
export interface OptionList {
  options: readonly Option[]
  isLoading?: boolean
  /** Given when the list did not come: reads it again. */
  retry?: () => void
}
export type OptionLists = Partial<Record<ChoiceKey, OptionList>>

export interface Circle {
  value: string
  label: string
  icon: IconName
}

/** A circle that leads to another section. */
export interface CircleLink extends Circle {
  open: () => void
}

/** One of the two rows of pictures under the circles. */
export interface VisualTab {
  key: ChoiceKey
  /** When the row is not called by its filter's own name. */
  title?: string
  /** A logo in a white box, or a picture that stands on the page. */
  look: 'logo' | 'photo'
  /** How many stand in the row. The rest are behind "عرض الكل". */
  limit?: number
  /** A choice that ends the row, however long the list is. */
  last?: string
}

/** The filters the quick bar can hold, and the order of the ads. */
export type PillKey = Exclude<FilterKey, 'wilaya' | 'mileage' | SwitchKey> | 'sort'

export interface SortOption {
  id: string
  label: string
}

/** What one kind of price can be: the ranges to tap, and the slider's end and step. */
export interface PriceScale {
  ranges: readonly Range[]
  max: number
  step: number
}

/** A slider's ends. At an end it asks for nothing. */
export interface SliderScale {
  min: number
  max: number
  step: number
}

/** A row of the filters' sheet: chips to tap, a list of its own to open, or a slider. */
export type SheetRow =
  | { kind: 'sort' }
  | { kind: 'chips'; key: ChoiceKey }
  | { kind: 'pick'; key: ChoiceKey | PlaceKey }
  | { kind: 'slider'; key: 'price' }
  | { kind: 'slider'; key: Exclude<RangeKey, 'price'>; scale: SliderScale }

/** Everything that sets one section apart from another. The page and its parts know no section by name. */
export interface BrowseSection {
  id: SectionId
  /** The big line over the search, in two parts. */
  headline: readonly [string, string]
  /** What the search bar writes by itself while nobody writes in it. */
  typing: readonly [string, ...string[]]
  countWords: CountWords
  emptyTitle: string
  /** The round choices. Their filter is the page's main one: it has no chip under the count. */
  circles: { key: ChoiceKey; options: readonly Circle[]; link?: CircleLink }
  visual: readonly [VisualTab, ...VisualTab[]]
  /** The bar that comes with the scroll, in order. */
  pills: readonly PillKey[]
  sheet: { main: readonly SheetRow[]; more: readonly SheetRow[] }
  /** The first is the order the server gives by itself. */
  sorts: readonly [SortOption, ...SortOption[]]
  priceScale: (filters: Filters) => PriceScale
  useOptions: (filters: Filters) => OptionLists
  /** What a link to the page asks for. */
  readRoute: (params: RouteParams) => BrowseState
  request: (state: BrowseState) => ListRequest
  /** Opens the section's own form. */
  addListing: () => void
  banner: SectionBanner
}

/** The section's own banner at the end of the list. */
export interface SectionBanner {
  title: string
  text: string
  action: string
  /** The scene, and the strip of it that rises over the card's upper edge. */
  scene: number
  rise: number
}
