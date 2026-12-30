import React from 'react'
import { useFocusEffect } from 'expo-router'
import { useAuthStore } from '../store/authStore'
import { useAccountCounts } from './useAccountCounts'
import { useSellerReviewSummary } from './reviews/useSellerReviewSummary'
import { useMyOperators } from './useEquipment'
import { useLogout } from './useLogout'
import {
  PersistedProfileCounts,
  readProfileCounts,
  writeProfileCounts,
} from '../utils/profileCountsStorage'
import { authApi } from '../api/auth'
import { formatLocation } from '../utils/mappers'
import { resolveUploadUrl } from '../utils/uploadUrl'
import { keepingPresses } from '../utils/switchPresses'

/** Everything the account page shows. */
export function useProfileOverview() {
  const { user } = useAuthStore()
  const handleLogout = useLogout()
  const counts = useAccountCounts(Boolean(user))
  const rating = useSellerReviewSummary(user?.id)
  const { data: myOperators, isLoading: isOperatorLoading } = useMyOperators(!!user)

  const [persisted, setPersisted] = React.useState<{ userId: string; counts: PersistedProfileCounts } | null>(null)

  React.useEffect(() => {
    const uid = user?.id
    if (!uid) {
      setPersisted(null)
      return
    }
    let cancelled = false
    setPersisted((previous) => (previous?.userId === uid ? previous : null))
    void readProfileCounts(uid).then((stored) => {
      if (!cancelled && stored) setPersisted({ userId: uid, counts: stored })
    })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  const stored = user?.id && persisted?.userId === user.id ? persisted.counts : undefined
  const listingsCount = counts.listingsCount ?? stored?.listingsCount
  const favoritesCount = counts.favoritesCount ?? stored?.favoritesCount

  React.useEffect(() => {
    if (!user?.id || (counts.listingsCount === undefined && counts.favoritesCount === undefined)) return
    void writeProfileCounts(user.id, { listingsCount, favoritesCount })
  }, [user?.id, counts.listingsCount, counts.favoritesCount, listingsCount, favoritesCount])

  const [isProfileRefreshError, setIsProfileRefreshError] = React.useState(false)
  const [isRefreshingProfile, setIsRefreshingProfile] = React.useState(false)

  const refreshProfile = React.useCallback(async () => {
    setIsRefreshingProfile(true)
    setIsProfileRefreshError(false)
    const withPresses = keepingPresses()
    try {
      const res = await authApi.me()
      const data = res.data as any
      const freshUser = data?.user ?? data
      if (freshUser?.id) {
        useAuthStore.setState((state) => {
          const merged = withPresses({ ...state.user, ...freshUser })
          // If API explicitly returns null or empty for avatar, clear both avatar and avatarUrl
          if (freshUser.avatarUrl === null || freshUser.avatarUrl === '') {
            merged.avatarUrl = undefined
            merged.avatar = undefined
          }
          if (freshUser.avatar === null || freshUser.avatar === '') {
            merged.avatar = undefined
          }
          return { user: merged }
        })
      }
    } catch {
      setIsProfileRefreshError(true)
    } finally {
      setIsRefreshingProfile(false)
    }
  }, [])

  // Refresh user data from API when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      refreshProfile()
    }, [refreshProfile])
  )

  const handleRetryProfile = async () => {
    await Promise.all([refreshProfile(), counts.refetch()])
  }

  const displayName = user?.displayName || (user as any)?.name || user?.username || 'مستخدم'
  const handle = user?.username ? `\u2066@${user.username}\u2069` : ''

  // Prioritize avatarUrl; if explicitly empty or null, do NOT fall back to legacy avatar
  const rawAvatar =
    user?.avatarUrl !== undefined && user?.avatarUrl !== null
      ? user.avatarUrl
      : user?.avatar || null

  return {
    user,
    displayName,
    handle,
    avatarUrl: resolveUploadUrl(rawAvatar),
    firstLetter: displayName.charAt(0),
    locationName: user ? formatLocation(user) : '',
    listingsCount: listingsCount ?? '—',
    favoritesCount: favoritesCount ?? '—',
    averageRating: rating.averageRating,
    reviewCount: rating.reviewCount,
    operator: { isLoading: isOperatorLoading, id: myOperators?.[0]?.id },
    handleLogout,
    isStaleError: Boolean(user && (isProfileRefreshError || counts.isError)),
    isRefreshing: isRefreshingProfile || counts.isRefetching,
    handleRetryProfile,
  }
}
