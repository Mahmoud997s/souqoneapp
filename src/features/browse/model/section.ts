import type { MaterialCommunityIcons } from '@expo/vector-icons'
import type { useLocalSearchParams } from 'expo-router'
import { SECTION_NAMES, type SectionId } from '../../../constants/sectionNames'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import type { CountWords } from '../../../utils/countAr'
import type { ListRequest } from '../api/listRequest'
import type { BrowseActions } from '../hooks/useBrowseState'
import { BROWSE_TEXTS } from '../browseTexts'
import type { BrowseState, ChoiceKey, FilterKey, Filters, ListKey, MoneyKey, PlaceKey, Range, RangeKey, SwitchKey, TextKey } from './filters'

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
  /** Said under its picture, where the whole name has no room. */
  short?: string
  picture?: OptionPicture
  /** Stands in the box of a choice that has no logo. A brand with neither shows its first letters. */
  icon?: IconName
}

/** What a filter can be set to. Some lists stand in the app, and some are read from the server. */
export interface OptionList {
  options: readonly Option[]
  isLoading?: boolean
  /** Given when the list did not come: reads it again. */
  retry?: () => void
}
export type OptionLists = Partial<Record<ListKey, OptionList>>

export interface Circle {
  /** The filter it sets. */
  key: ChoiceKey
  value: string
  label: string
  icon: IconName
}

/** A circle that leads to another section. */
export interface CircleLink extends Omit<Circle, 'key'> {
  open: () => void
}

/** One of the two rows of pictures under the circles. */
export interface VisualTab {
  key: ListKey
  /** When the row is not called by its filter's own name. */
  title?: string
  /** A logo or an icon in a white box, a picture that stands on the page, or a name alone. */
  look: 'logo' | 'icon' | 'photo' | 'name'
  /** How many stand in the row. The rest are behind "عرض الكل". */
  limit?: number
  /** A choice that ends the row, however long the list is. */
  last?: string
}

/** The filters the quick bar can hold, and the order of the ads. */
export type PillKey = Exclude<FilterKey, 'wilaya' | 'mileage' | 'nearMe' | 'premium' | TextKey> | 'sort'

export interface SortOption {
  id: string
  label: string
}

/** What one kind of price, or a day's wage, can be: the ranges to tap, and the slider's end and step. */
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

/** A row of the filters' sheet: chips to tap, a list of its own to open, a word to write, a slider, or a switch. */
export type SheetRow =
  | { kind: 'sort' }
  | { kind: 'chips'; key: ChoiceKey }
  /** With a title when the row is not called by its filter's own name. */
  | { kind: 'pick'; key: ListKey | PlaceKey; title?: string }
  | { kind: 'text'; key: TextKey; example: string }
  | { kind: 'switch'; key: SwitchKey; note?: string }
  | { kind: 'near'; key: 'nearMe' }
  | { kind: 'slider'; key: MoneyKey }
  | { kind: 'slider'; key: Exclude<RangeKey, MoneyKey>; scale: SliderScale }

/** A section, or every section at once. */
export type BrowseId = SectionId | 'all'

export const browseName = (id: BrowseId): string => (id === 'all' ? BROWSE_TEXTS.all : SECTION_NAMES[id])

/** A few ads of one section, in a list of them all. */
export interface SectionPeek {
  id: string
  peek: SectionId
  /** How many the section has for what was asked. */
  total: number
  items: UnifiedCardItem[]
}

/** A line of a page's list: an ad, or a section's few. */
export type BrowseRow = UnifiedCardItem | SectionPeek

/** Everything that sets one section apart from another. The page and its parts know no section by name. */
export interface BrowseSection {
  id: BrowseId
  /** The big line over the search, in two parts. */
  headline: readonly [string, string]
  /** What the search bar writes by itself while nobody writes in it. */
  typing: readonly [string, ...string[]]
  countWords: CountWords
  /** When nothing is what was asked for. */
  emptyTitle: string
  /** When the section has no ads at all, where the page's own words do not fit it. */
  whenEmpty?: { title: string; text: string; add: string }
  /** Its ads are people, on cards of their own. */
  hasPeople?: boolean
  /** The round choices. A circle that is lit says enough, so its filter has a chip under the count only when told to. */
  circles: { options: readonly Circle[]; link?: CircleLink; haveChips?: boolean }
  visual?: readonly [VisualTab, ...VisualTab[]]
  /** What stands over the ads of a section that has no pictures to choose by. */
  Lead?: React.ComponentType<{ state: BrowseState; actions: BrowseActions }>
  /** Draws a section's few, in a list that holds them. */
  Peek?: React.ComponentType<{ row: SectionPeek }>
  /** What a section adds round its banner at the end of the list. */
  End?: React.ComponentType<React.PropsWithChildren>
  /** The bar that comes with the scroll, in order. */
  pills: readonly PillKey[]
  sheet: { main: readonly SheetRow[]; more: readonly SheetRow[] }
  /** The place can be where the phone is too. */
  hasNearMe?: boolean
  /** The first is the order the server gives by itself. None when that is the only one. */
  sorts?: readonly SortOption[]
  /** None when the section is filtered by neither a price nor a wage. */
  priceScale?: (filters: Filters) => PriceScale
  useOptions: (filters: Filters) => OptionLists
  /** What a link to the page asks for. */
  readRoute: (params: RouteParams) => BrowseState
  request: (state: BrowseState) => ListRequest
  /** Opens the section's own form. */
  addListing: () => void
  /** None where no one section is asked for: the list then just ends. */
  banner?: SectionBanner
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
