import { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useBrands } from '../../../hooks/useCars'
import { useAuthStore } from '../../../store/authStore'
import type { HomeFeedPage } from '../api/homeFeedTypes'
import { buildModuleRows } from '../utils/buildHomeRows'
import { pickHomeBrands } from '../utils/homeBrands'
import type { HomeFeedSnapshot } from '../utils/homeFeedSnapshot'
import { homeViewerKey } from './homeFeedKeys'
import { homeFirstPageOptions, homeSnapshotOptions, type HomePlace } from './homeFirstPage'
import { useReusedRows } from './useReusedRows'

export interface UseHomeModulesOptions {
  place: HomePlace
  /** Listings removed while scrolling; they drop out of the rows at once. */
  removedKeys?: ReadonlySet<string>
}

const modulesOfPage = (page: HomeFeedPage) => page.modules
const modulesOfSnapshot = (snapshot: HomeFeedSnapshot | null) => snapshot?.page.modules ?? null

/**
 * The parts of the home above the list. They come with page one of "all", whichever
 * tab is open, so a tab change asks for its own list and leaves them as they are.
 */
export function useHomeModules({ place, removedKeys }: UseHomeModulesOptions) {
  const viewer = homeViewerKey(useAuthStore((s) => s.user?.id ?? null))
  const { data: live, refetch } = useQuery({ ...homeFirstPageOptions(viewer, 'all', place), select: modulesOfPage })
  const { data: stored } = useQuery({ ...homeSnapshotOptions(viewer, 'all'), select: modulesOfSnapshot })
  // Null is an answer: the server could not read them, so no older ones are shown as if they were live.
  const modules = live === undefined ? (stored ?? null) : live

  // The app's one list of brands, the same the cars page reads. The home does not wait for it.
  const { data: carBrands } = useBrands()
  const brands = useMemo(() => pickHomeBrands(carBrands ?? []), [carBrands])

  const rows = useReusedRows(useMemo(() => buildModuleRows(modules, brands, removedKeys), [modules, brands, removedKeys]))
  const refresh = useCallback(async () => void (await refetch()), [refetch])
  return { rows, refresh }
}
