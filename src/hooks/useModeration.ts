import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { moderationApi } from '../api/moderation'
import { dropHomeFeed } from '../features/home/hooks/dropHomeFeed'
import { homeViewerKey } from '../features/home/hooks/homeFeedKeys'
import { useAuthStore } from '../store/authStore'
import type { BlockedUserItem } from '../types/moderation.types'
import { parseListEnvelope } from '../utils/parseListEnvelope'
import { searchQueryKeys } from './searchQueryKeys'
import { busQueryKeys } from '../utils/query-keys/busQueryKeys'
import { listingKeys } from '../utils/query-keys/carQueryKeys'
import { equipmentQueryKeys } from '../utils/query-keys/equipmentQueryKeys'
import { operatorQueryKeys } from '../utils/query-keys/operatorQueryKeys'
import { partQueryKeys } from '../utils/query-keys/partQueryKeys'
import { sectionSuggestionKeys } from '../utils/query-keys/sectionSuggestionKeys'
import { serviceQueryKeys } from '../utils/query-keys/serviceQueryKeys'

export const BLOCKED_USERS_QUERY_KEY = ['blocked-users'] as const
export const BLOCKED_USERS_PAGE_SIZE = 20

export function useBlockedUsersInfinite(enabled = true) {
  return useInfiniteQuery({
    queryKey: BLOCKED_USERS_QUERY_KEY,
    queryFn: async ({ pageParam = 1 }) => {
      const res = await moderationApi.getBlockedUsers({
        page: pageParam,
        limit: BLOCKED_USERS_PAGE_SIZE,
      })
      const parsed = parseListEnvelope<BlockedUserItem>(res.data)
      return {
        items: parsed.items,
        meta: parsed.meta,
        hasNextPage: parsed.hasNextPage,
        page: parsed.meta?.page ?? pageParam,
      }
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasNextPage ? lastPage.page + 1 : undefined),
    enabled,
  })
}

/** First key part of every cached list that leaves out the ads or the chats of a blocked account. */
const BLOCK_DEPENDENT_ROOTS: ReadonlySet<unknown> = new Set([
  BLOCKED_USERS_QUERY_KEY[0],
  'chat-rooms',
  'chat-messages',
  'public-profile',
  'public-profile-listings',
  'car-listings',
  'car-listings-infinite',
  'buses_infinite',
  'equipment-infinite',
  'operators',
  'operators-infinite',
  'parts-infinite',
  'services-infinite',
  listingKeys.similar('')[0],
  busQueryKeys.similar('')[0],
  equipmentQueryKeys.similar('')[0],
  partQueryKeys.similar('')[0],
  serviceQueryKeys.similar('')[0],
  operatorQueryKeys.similar('')[0],
  sectionSuggestionKeys.latest('')[0],
  searchQueryKeys.results()[0],
  searchQueryKeys.autocomplete()[0],
])

function useBlockChangeMutation<TResult>(change: (userId: string) => Promise<{ data: TResult }>) {
  const queryClient = useQueryClient()
  const viewer = homeViewerKey(useAuthStore((state) => state.user?.id))
  return useMutation({
    mutationFn: async (userId: string) => (await change(userId)).data,
    onSuccess: (_data, userId) => {
      void queryClient.invalidateQueries({
        predicate: ({ queryKey: [root, id] }) => BLOCK_DEPENDENT_ROOTS.has(root) || (root === 'user' && id === userId),
      })
      void dropHomeFeed(queryClient, viewer)
    },
  })
}

export const useBlockUserMutation = () => useBlockChangeMutation((userId) => moderationApi.blockUser(userId))

export const useUnblockUserMutation = () => useBlockChangeMutation((userId) => moderationApi.unblockUser(userId))
