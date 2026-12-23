import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import type { HomeFeedPage } from '../api/homeFeedTypes'
import { homeViewerKey } from '../hooks/homeFeedKeys'
import { homeFirstPageOptions, homeSnapshotOptions, type HomePlace } from '../hooks/homeFirstPage'
import type { HomeFeedSnapshot } from '../utils/homeFeedSnapshot'

const placeOfPage = (page: HomeFeedPage) => page.location
const placeOfSnapshot = (snapshot: HomeFeedSnapshot | null) => snapshot?.page.location ?? null

/** Where the server ranked the home for: it comes with page one of "all", which every section asks for. */
export function usePlaceAnswer(place: HomePlace) {
  const viewer = homeViewerKey(useAuthStore((s) => s.user?.id ?? null))
  const { data: answer = null, isError } = useQuery({ ...homeFirstPageOptions(viewer, 'all', place), select: placeOfPage })
  const { data: saved = null } = useQuery({ ...homeSnapshotOptions(viewer, 'all'), select: placeOfSnapshot })
  // Another account does not start from this one's place.
  const [last, setLast] = useState({ viewer, answer })
  if (last.viewer !== viewer || (answer && answer !== last.answer)) setLast({ viewer, answer })
  return {
    /** For the place the home asks with now; none until it comes. */
    answer,
    /** The latest one, from the last open too, so the button is not blank meanwhile. */
    latest: answer ?? last.answer ?? saved,
    isError,
  }
}
