import {
  SECTION_CONDITION_OPTIONS,
  type ConditionOption,
  type ConditionSection,
} from '../../constants/conditions'
import {
  ALL_SEARCH_TAB_ID,
  SEARCH_ENTITY_TYPES,
  SEARCH_TYPES,
  supportsSearchFilter,
  type SearchTabId,
} from './searchTypes'

function sectionOptions(tab: string): readonly ConditionOption[] {
  return Object.prototype.hasOwnProperty.call(SECTION_CONDITION_OPTIONS, tab)
    ? SECTION_CONDITION_OPTIONS[tab as ConditionSection]
    : []
}

const CONDITION_TABS = SEARCH_ENTITY_TYPES.filter((type) => SEARCH_TYPES[type].supportsCondition).map(
  (type) => SEARCH_TYPES[type].tabId,
)

/** «الكل» searches every section at once, so it offers only the conditions every one of them has. */
const ALL_TAB_OPTIONS = sectionOptions(CONDITION_TABS[0] ?? '').filter((option) =>
  CONDITION_TABS.every((tab) => sectionOptions(tab).some((other) => other.value === option.value)),
)

/** The condition choices a search tab offers (without «الكل»); empty when the tab has no condition filter. */
export function searchConditionOptions(tab: SearchTabId): readonly ConditionOption[] {
  if (!supportsSearchFilter(tab, 'condition')) return []
  return tab === ALL_SEARCH_TAB_ID ? ALL_TAB_OPTIONS : sectionOptions(tab)
}

/** The condition to search with: the code when the tab offers it, otherwise undefined. */
export function searchConditionFor(tab: SearchTabId, condition: string | undefined): string | undefined {
  return condition ? searchConditionOptions(tab).find((option) => option.value === condition)?.value : undefined
}

/** The tab's word for a condition code, or undefined when the tab does not offer it. */
export function searchConditionLabel(tab: SearchTabId, condition: string | undefined): string | undefined {
  return condition ? searchConditionOptions(tab).find((option) => option.value === condition)?.label : undefined
}
