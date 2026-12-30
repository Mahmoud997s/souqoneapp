import { useInfiniteQuery } from '@tanstack/react-query'
import { favoritesApi } from '../api/favorites'
import { parseListEnvelope } from '../utils/parseListEnvelope'
import { favoriteCard, favoriteTypesOf } from '../utils/favoriteCard'
import type { FavoritesTabId } from '../utils/favoritesCategoryTabs'
import { uniqueBy } from '../utils/pagedItems'
import type { UnifiedCardItem } from '../types/unified-card.types'
import { cardKey } from '../utils/cardItemHelpers'

const PAGE_SIZE = 20

/** Each card once: a heart pressed elsewhere moves the last card of a page to the next. */
const cardsOf = ({ pages }: { pages: { items: UnifiedCardItem[] }[] }) =>
  uniqueBy(pages.flatMap((page) => page.items), cardKey)

/** The favorites of one tab, a page at a time. The server filters by type, so each page is full. */
export function useFavorites(tab: FavoritesTabId) {
  return useInfiniteQuery({
    queryKey: ['favorites', 'list', tab],
    queryFn: async ({ pageParam }) => {
      const { data } = await favoritesApi.list({ type: favoriteTypesOf(tab), page: pageParam, limit: PAGE_SIZE })
      const { items, hasNextPage } = parseListEnvelope<object>(data)
      return { items: items.flatMap((favorite) => favoriteCard(favorite) ?? []), hasNextPage }
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) => (lastPage.hasNextPage ? pages.length + 1 : undefined),
    select: cardsOf,
  })
}
