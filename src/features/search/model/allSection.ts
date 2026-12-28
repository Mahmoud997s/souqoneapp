import { router } from 'expo-router'
import { getDealTypeOptions } from '../../../constants/options/dealType'
import contract from '../../../constants/options/options-contract.json'
import { postEntryRoute } from '../../../navigation/listingRoutes'
import { decodeSearchParam } from '../../../utils/browse-filters/routeParams'
import { COUNT_WORDS } from '../../../utils/countWords'
import { BROWSE_TEXTS } from '../../browse/browseTexts'
import { priceRanges } from '../../browse/model/ranges'
import type { BrowseSection, OptionLists, PriceScale } from '../../browse/model/section'
import { optionsOf } from '../../browse/sections/shared/optionLists'
import { readPlace } from '../../browse/sections/shared/readPlace'
import { ALL_SORTS, allRequest } from '../api/allRequest'
import { RecentSearches } from '../components/RecentSearches'
import { SectionPeekRow } from '../components/SectionPeekRow'
import { SEARCH_TEXTS as T } from '../searchTexts'

const PRICES: PriceScale = { ranges: priceRanges([100, 1000, 5000, 15_000]), max: 30_000, step: 100 }

/** Ads are new or used in every section that says their state; the rest of the states belong to a section's own page. */
const OPTIONS: OptionLists = {
  deal: { options: getDealTypeOptions('cars') },
  condition: { options: optionsOf(contract.labels.itemCondition, ['NEW', 'USED']) },
}

const SORT_LABELS: Record<keyof typeof ALL_SORTS, string> = { priceLow: 'السعر: الأقل', priceHigh: 'السعر: الأعلى' }

/** Every section at once: a few ads of each under its name. */
export const ALL_SECTION: BrowseSection = {
  id: 'all',
  headline: T.headline,
  typing: T.typing,
  countWords: COUNT_WORDS.result,
  emptyTitle: T.noMatches,
  whenEmpty: { title: T.empty, text: BROWSE_TEXTS.empty.text, add: BROWSE_TEXTS.empty.add },
  circles: { options: [] },
  Lead: RecentSearches,
  Peek: SectionPeekRow,
  pills: ['governorate', 'price', 'deal', 'condition', 'sort'],
  sheet: {
    main: [
      { kind: 'sort' },
      { kind: 'chips', key: 'deal' },
      { kind: 'pick', key: 'governorate' },
      { kind: 'pick', key: 'wilaya' },
      { kind: 'slider', key: 'price' },
      { kind: 'chips', key: 'condition' },
    ],
    more: [],
  },
  sorts: [{ id: 'newest', label: 'الأحدث' }, ...Object.entries(SORT_LABELS).map(([id, label]) => ({ id, label }))],
  priceScale: () => PRICES,
  useOptions: () => OPTIONS,
  readRoute: (params) => ({ text: decodeSearchParam(params.q), filters: readPlace(params), sort: null }),
  request: allRequest,
  addListing: () => router.push(postEntryRoute()),
}
