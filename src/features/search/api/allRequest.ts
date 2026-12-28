import { searchApi, type SearchParams } from '../../../api/search'
import { TIMEOUT_LIST_SEARCH_MS } from '../../../api/client'
import { searchQueryKeys } from '../../../hooks/searchQueryKeys'
import { deviceIdHeaders } from '../../../services/deviceId'
import { fieldsOf } from '../../../utils/fields'
import { searchCards } from '../../../utils/search/searchCards'
import { isSearchEntityType, SEARCH_TYPES } from '../../../utils/search/searchTypes'
import type { ListPage, ListRequest } from '../../browse/api/listRequest'
import type { BrowseState } from '../../browse/model/filters'
import { limitsOf } from '../../browse/sections/shared/queryParts'

/** Each section shows this many of its ads; the rest are on its own page. */
export const PEEK = 2

/** Each order «all» offers, but the first one: that is the server's own. */
export const ALL_SORTS = { priceLow: 'price:asc', priceHigh: 'price:desc' } as const

const isAllSort = (sort: string | null): sort is keyof typeof ALL_SORTS => sort !== null && sort in ALL_SORTS

/** What the server is asked for. A filter that is off is left out of the question. */
export function toAllQuery({ text, filters, sort }: BrowseState): SearchParams {
  const price = limitsOf(filters.price)
  return {
    view: 'sections',
    limit: PEEK,
    q: text.trim() || undefined,
    dealType: filters.deal,
    condition: filters.condition,
    governorateId: filters.governorate?.id,
    wilayaId: filters.wilaya?.id,
    minPrice: price.min,
    maxPrice: price.max,
    sortBy: isAllSort(sort) ? ALL_SORTS[sort] : undefined,
  }
}

/**
 * The answer's sections as the rows of a list: those that have ads, in the server's order. An answer of another
 * shape is an error, so the page says so instead of showing nothing. A section the app has no page for is left out.
 */
export function readSections(answer: unknown): ListPage {
  const sections = fieldsOf(answer).sections
  if (!Array.isArray(sections)) throw new Error('Invalid search answer: no sections')
  const known = sections.flatMap((entry) => {
    const { entityType, items, total } = fieldsOf(entry)
    if (!Array.isArray(items) || typeof total !== 'number') throw new Error('Invalid search section')
    return isSearchEntityType(entityType) ? [{ peek: SEARCH_TYPES[entityType].tabId, total, items: searchCards(items) }] : []
  })
  return {
    items: known.filter(({ items }) => items.length > 0).map((section) => ({ id: `peek-${section.peek}`, ...section })),
    total: known.reduce((sum, { total }) => sum + total, 0),
    hasMore: false,
  }
}

export function allRequest(state: BrowseState): ListRequest {
  const query = toAllQuery(state)
  return {
    key: [...searchQueryKeys.sections(), query],
    read: async ({ signal }) => {
      const { data } = await searchApi.search(query, {
        signal,
        headers: await deviceIdHeaders(),
        timeout: TIMEOUT_LIST_SEARCH_MS,
        skipErrorDialog: true,
      })
      return readSections(data)
    },
  }
}
