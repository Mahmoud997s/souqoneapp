import { useCallback, useSyncExternalStore } from 'react'
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { favoritesApi } from '../../api/favorites'
import { useRequireAuth } from '../../hooks/listing-detail/useRequireAuth'
import { toastService } from '../../store/toastStore'
import { favoriteKey } from './favoriteEntityTypes'
import { useIsFavoriteId, FAVORITE_IDS_QUERY_KEY } from './useFavoriteIds'
import { getDetailErrorKind, getMutationErrorMessage } from '../../utils/listing-detail/getDetailErrorKind'
import { detailRoute, hrefToPath } from '../../navigation/listingRoutes'

export interface UseFavoriteToggleOptions {
  /** The path to redirect guests to after login. Defaults to `/listings/${id}`. */
  redirectPath?: string
  /** The listing / item title to display in the success toast */
  title?: string
}

export interface UseFavoriteToggleReturn {
  isFavorite: boolean
  isBusy: boolean
  toggle: () => void
}

/** One tap. It names its own listing, because the card may show another one by the time the server answers. */
interface FavoriteTap {
  entityType: string
  id: string
  favorited: boolean
  title?: string
}

const tapKey = (key: string) => ['favorite-toggle', key] as const

/** Changes one listing in the loaded favourites and leaves every other heart as it is now. */
function setFavorited(queryClient: QueryClient, { entityType, id }: FavoriteTap, favorited: boolean): void {
  queryClient.setQueryData<Set<string>>(FAVORITE_IDS_QUERY_KEY, (loaded) => {
    if (!loaded) return undefined
    const next = new Set(loaded)
    if (favorited) next.add(favoriteKey(entityType, id))
    else next.delete(favoriteKey(entityType, id))
    return next
  })
}

function showSaved(favorited: boolean, title: string | undefined): void {
  toastService.show(
    favorited
      ? { kind: 'success', icon: 'heart', title: 'تمت إضافة الإعلان إلى المفضلة', message: title }
      : { kind: 'neutral', icon: 'heart-dislike-outline', title: 'تمت إزالة الإعلان من المفضلة', message: title },
  )
}

function showFailed(error: unknown): void {
  if (getDetailErrorKind(error) === 'canceled') return
  toastService.show({ kind: 'error', title: getMutationErrorMessage(error, 'تعذّر تحديث المفضلة، حاول مرة أخرى') })
}

/** What a tap still waiting for the server asked for, on any screen that shows this listing. */
function usePendingTap(key: string): boolean | undefined {
  const mutations = useQueryClient().getMutationCache()
  return useSyncExternalStore(
    useCallback((onChange) => mutations.subscribe(onChange), [mutations]),
    () => mutations.find<unknown, Error, FavoriteTap>({ mutationKey: tapKey(key), status: 'pending' })?.state.variables?.favorited,
  )
}

export function useFavoriteToggle(
  entityType: string | null | undefined,
  id: string | null | undefined,
  initialIsFavorite: boolean = false,
  { redirectPath, title }: UseFavoriteToggleOptions = {},
): UseFavoriteToggleReturn {
  const queryClient = useQueryClient()
  const { requireAuth } = useRequireAuth()
  const key = entityType && id ? favoriteKey(entityType, id) : ''

  const { mutate } = useMutation({
    mutationKey: tapKey(key),
    mutationFn: (tap: FavoriteTap) => favoritesApi.add(tap.entityType, tap.id),
    onMutate: (tap) => setFavorited(queryClient, tap, tap.favorited),
    onSuccess: (res, tap) => {
      const favorited = typeof res?.data?.favorited === 'boolean' ? res.data.favorited : tap.favorited
      setFavorited(queryClient, tap, favorited)
      showSaved(favorited, tap.title)
    },
    onError: (error, tap) => {
      setFavorited(queryClient, tap, !tap.favorited)
      showFailed(error)
    },
    onSettled: () => {
      const areLoaded = queryClient.getQueryData(FAVORITE_IDS_QUERY_KEY) !== undefined
      void queryClient.invalidateQueries({ queryKey: ['favorites'] })
      const idsRead = queryClient.invalidateQueries({ queryKey: FAVORITE_IDS_QUERY_KEY })
      // Before the first read there is no list to hold the new heart, so the tap counts until the list arrives.
      return areLoaded ? undefined : idsRead
    },
  })

  const pendingTap = usePendingTap(key)
  const loadedState = useIsFavoriteId(key)
  const isFavorite = pendingTap ?? loadedState ?? initialIsFavorite

  const toggle = useCallback(() => {
    if (!entityType || !id) return
    requireAuth(redirectPath ?? hrefToPath(detailRoute(entityType, id)), () => {
      if (queryClient.isMutating({ mutationKey: tapKey(key) }) > 0) return
      mutate({ entityType, id, favorited: !isFavorite, title })
    })
  }, [entityType, id, key, isFavorite, title, redirectPath, requireAuth, mutate, queryClient])

  return { isFavorite, isBusy: pendingTap !== undefined, toggle }
}
