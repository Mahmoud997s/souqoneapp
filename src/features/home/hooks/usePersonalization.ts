import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import { personalizationApi, type PersonalizationState } from '../api/personalization'
import { forgetHomeFeedSnapshots } from '../utils/homeFeedSnapshot'
import { homeFeedKeys, homeViewerKey } from './homeFeedKeys'

/**
 * The settings privacy section (plan phase 4, privacy). `enabled` is the
 * home flag: while it is off nothing is read or sent, as on the old home.
 * After a change, the home's pages are dropped so the next open is ranked
 * the new way.
 */
export function usePersonalization({ enabled }: { enabled: boolean }) {
  const queryClient = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const viewer = homeViewerKey(userId)
  const key = homeFeedKeys.personalization(viewer)

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => personalizationApi.get(signal),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })

  // The pages and the phone's copy of page one (P11) were ranked the old way.
  const dropFeed = () => {
    queryClient.removeQueries({ queryKey: [...homeFeedKeys.all, 'feed'] })
    void forgetHomeFeedSnapshots(viewer)
  }

  const setMutation = useMutation({
    mutationFn: (next: boolean) => personalizationApi.set(next),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<PersonalizationState>(key)
      queryClient.setQueryData<PersonalizationState>(key, { enabled: next, updatedAt: previous?.updatedAt ?? null })
      return { previous }
    },
    onError: (_err, _next, ctx) => {
      queryClient.setQueryData(key, ctx?.previous)
    },
    onSuccess: (state) => {
      queryClient.setQueryData(key, state)
      dropFeed()
    },
  })

  const clearMutation = useMutation({
    mutationFn: () => personalizationApi.clearData(),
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
