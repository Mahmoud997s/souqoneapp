import { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import type { HomeFeedPage } from '../api/homeFeedTypes'
import { buildModuleRows, type BuildModuleRowsOptions } from '../utils/buildHomeRows'
import type { HomeFeedSnapshot } from '../utils/homeFeedSnapshot'
import { homeViewerKey } from './homeFeedKeys'
import { homeFirstPageOptions, homeSnapshotOptions, type HomePlace } from './homeFirstPage'
import { useReusedRows } from './useReusedRows'

export interface UseHomeModulesOptions extends BuildModuleRowsOptions {
  place: HomePlace
}

const modulesOfPage = (page: HomeFeedPage) => page.modules
const modulesOfSnapshot = (snapshot: HomeFeedSnapshot | null) => snapshot?.page.modules ?? null

/**
 * The parts of the home above the list. They come with page one of "all", whichever
 * tab is open, so a tab change asks for its own list and leaves them as they are.
 */
export function useHomeModules({ place, removedKeys, ownKey }: UseHomeModulesOptions) {
  const viewer = homeViewerKey(useAuthStore((s) => s.user?.id ?? null))
  const { data: live, refetch } = useQuery({ ...homeFirstPageOptions(viewer, 'all', place), select: modulesOfPage })
  const { data: stored } = useQuery({ ...homeSnapshotOptions(viewer, 'all'), select: modulesOfSnapshot })
  // Null is an answer: the server could not read them, so no older ones are shown as if they were live.
  const modules = live === undefined ? (stored ?? null) : live

  const rows = useReusedRows(useMemo(() => buildModuleRows(modules, { removedKeys, ownKey }), [modules, removedKeys, ownKey]))
  const refresh = useCallback(async () => void (await refetch()), [refetch])
  return { rows, refresh }
}
