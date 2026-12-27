import { useCallback, useMemo } from 'react'
import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { itemsOfPages } from '../../../utils/pagedItems'
import { requestErrorKind } from '../../../utils/requestErrorKind'
import type { ListPage, ListRequest } from '../api/listRequest'

const PAGE_SIZE = 20
const FIRST_PAGE = 1

/** The ads of one question, page by page. Every question keeps its own answer, so going back to it shows it at once. */
export function useBrowseList({ key, read }: ListRequest) {
  const queryClient = useQueryClient()
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam, signal }) => read({ page: pageParam, limit: PAGE_SIZE, signal }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: ({ hasMore }, _pages, page) => (hasMore ? page + 1 : undefined),
  })
  const { data, error, refetch, fetchNextPage, isFetchNextPageError, isFetchingNextPage, isFetching, hasNextPage } = query
  const items = useMemo(() => itemsOfPages(data?.pages, (page) => page.items), [data])

  const loadMore = useCallback(() => {
    // A page that failed waits for the reader's tap, and a refresh is not cut short by the end of the list.
    if (hasNextPage && !isFetching && !isFetchNextPageError) void fetchNextPage()
  }, [hasNextPage, isFetching, isFetchNextPageError, fetchNextPage])
  const retryMore = useCallback(() => void fetchNextPage(), [fetchNextPage])

  /** Reads the list again from its first page. True once the ads on the screen are new. */
  const refresh = useCallback(async () => {
    queryClient.setQueryData<InfiniteData<ListPage, number>>(
      key,
      (shown) => shown && { pages: shown.pages.slice(0, 1), pageParams: shown.pageParams.slice(0, 1) },
    )
    return !(await refetch()).isError
  }, [queryClient, key, refetch])

  return {
    items,
    /** Of the whole list, or none before the first answer. */
    total: data?.pages[0]?.total ?? null,
    /** Why there is nothing to show. */
    errorKind: !data && error ? requestErrorKind(error) : null,
    /** The ads on the screen could not be read again. */
    isStale: Boolean(data) && query.isRefetchError,
    isRefetching: query.isRefetching,
    isLoadingMore: isFetchingNextPage,
    isMoreFailed: isFetchNextPageError,
    hasMore: hasNextPage,
    /** More than one page was read. */
    isLong: (data?.pages.length ?? 0) > 1,
    loadMore,
    retryMore,
    refresh,
    refetch,
  }
}

export type BrowseListState = ReturnType<typeof useBrowseList>
