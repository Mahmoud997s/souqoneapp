import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { moderationApi } from '../api/moderation'
import type { BlockedUserItem } from '../types/moderation.types'
import { parseListEnvelope } from '../utils/parseListEnvelope'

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

export function useBlockUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (userId: string) => {
      const res = await moderationApi.blockUser(userId)
      return res.data
    },
    onSuccess: (_data, userId) => {
      void queryClient.invalidateQueries({ queryKey: BLOCKED_USERS_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: ['chat-rooms'] })
      void queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
      void queryClient.invalidateQueries({ queryKey: ['user', userId] })
      void queryClient.invalidateQueries({ queryKey: ['public-profile'] })
    },
  })
}

export function useUnblockUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (userId: string) => {
      const res = await moderationApi.unblockUser(userId)
      return res.data
    },
    onSuccess: (_data, userId) => {
      void queryClient.invalidateQueries({ queryKey: BLOCKED_USERS_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: ['chat-rooms'] })
      void queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
      void queryClient.invalidateQueries({ queryKey: ['user', userId] })
      void queryClient.invalidateQueries({ queryKey: ['public-profile'] })
    },
  })
}
