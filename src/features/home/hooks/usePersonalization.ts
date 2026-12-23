import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import { useSearchHistoryStore } from '../../../store/searchHistoryStore'
import { personalizationApi, type PersonalizationState } from '../api/personalization'
import { dropFeedEventsWith } from '../events/feedEventsQueue'
import { dropHomeFeed } from './dropHomeFeed'
import { homeFeedKeys, homeViewerKey } from './homeFeedKeys'

/**
 * The settings privacy section (plan phase 4, privacy). Clearing and turning off delete what the
 * server learned and what this phone still keeps of it: recent searches and events not sent yet.
 * After a change, the home's pages are dropped so the next open is ranked the new way.
 */
export function usePersonalization() {
  const queryClient = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const viewer = homeViewerKey(userId)
  const key = homeFeedKeys.personalization(viewer)

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => personalizationApi.get(signal),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })

  // The pages were ranked the old way.
  const dropFeed = () => void dropHomeFeed(queryClient, viewer)

  const setMutation = useMutation({
    mutationFn: async (next: boolean) => {
      // Turning it on drops the events too: they are from when it was off.
      const state = await dropFeedEventsWith(() => personalizationApi.set(next))
      if (!next) await useSearchHistoryStore.getState().clear()
      return state
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<PersonalizationState>(key)
      queryClient.setQueryData<PersonalizationState>(key, { enabled: next, updatedAt: previous?.updatedAt ?? null })
      return { previous }
    },
    onError: (_err, _next, ctx) => {
      queryClient.setQueryData(key, ctx?.previous)
      // The server may have saved the change before the phone failed.
      void queryClient.invalidateQueries({ queryKey: key })
    },
    onSuccess: (state) => {
      queryClient.setQueryData(key, state)
      dropFeed()
    },
  })

  const clearMutation = useMutation({
    mutationFn: async () => {
      await dropFeedEventsWith(() => personalizationApi.clearData())
      await useSearchHistoryStore.getState().clear()
    },
    onSuccess: dropFeed,
  })

  return {
    /** Until the server answers, the switch shows its default (on). */
    personalized: query.data?.enabled ?? true,
    isLoading: query.isLoading,
    isError: query.isError,
    isSaving: setMutation.isPending,
    isClearing: clearMutation.isPending,
    setPersonalized: (next: boolean) => setMutation.mutateAsync(next),
    clearData: () => clearMutation.mutateAsync(),
  }
}
