import React from 'react'
import { View, StyleSheet, StatusBar } from 'react-native'
import { router, useIsFocused } from 'expo-router'
import { QueryClientContext } from '@tanstack/react-query'
import { invalidateSearchCaches } from '../../hooks/searchQueryKeys'
import { Colors } from '../../constants/colors'
import { DETAIL_STATE_TEXTS } from '../../constants/listing-detail/stateTexts'
import { Spacing } from '../../constants/spacing'
import { EmptyState } from '../ui/EmptyState'
import { ListingSkeleton } from './ListingSkeleton'

export type ListingStateKind = 'loading' | 'error' | 'notFound' | 'offline' | 'timeout' | 'serverError'

type FailureKind = Exclude<ListingStateKind, 'loading' | 'notFound'>

export interface ListingStatesProps {
  kind: ListingStateKind
  onRetry?: () => void
  onBack?: () => void
  title?: string
  subtitle?: string
}

const FAILURES: Record<FailureKind, { testID: string; icon: React.ComponentProps<typeof EmptyState>['icon']; color: string }> = {
  offline: { testID: 'detail-state-offline', icon: 'cloud-offline-outline', color: Colors.warning },
  timeout: { testID: 'detail-state-timeout', icon: 'time-outline', color: Colors.warning },
  serverError: { testID: 'detail-state-server-error', icon: 'server-outline', color: Colors.error },
  error: { testID: 'detail-state-error', icon: 'alert-circle-outline', color: Colors.error },
}

/** A message page: white, so the status bar is dark while the page is shown. */
function StateRoot({ testID, children }: { testID: string; children: React.ReactNode }) {
  const focused = useIsFocused()
  return (
    <View style={s.centerContainer} testID={testID}>
      {focused ? <StatusBar barStyle="dark-content" /> : null}
      {children}
    </View>
  )
}

/** A listing that turns out to be gone must not stay in cached search results (D-451 §7). */
function useDropGoneListingFromSearch(kind: ListingStateKind) {
  // The client is read from context, not useQueryClient, so the state still renders without a provider.
  const queryClient = React.useContext(QueryClientContext)
  React.useEffect(() => {
    if (kind === 'notFound' && queryClient) void invalidateSearchCaches(queryClient)
  }, [kind, queryClient])
}

/** What stands in place of a listing a screen is opening: its skeleton, or why it cannot be shown. */
export function ListingStates({ kind, onRetry, onBack, title, subtitle }: ListingStatesProps) {
  const handleBack = onBack ?? (() => router.back())
  useDropGoneListingFromSearch(kind)

  if (kind === 'loading') {
    return (
      <View style={s.loadingRoot} testID="detail-state-loading" accessibilityLabel="جاري التحميل" accessibilityState={{ busy: true }}>
        <ListingSkeleton onBack={handleBack} />
      </View>
    )
  }

  if (kind === 'notFound') {
    return (
      <StateRoot testID="detail-state-not-found">
        <EmptyState
          icon="car-outline"
          iconType="ionicons"
          iconColor={Colors.textMuted}
          title={title ?? 'الإعلان غير موجود'}
          subtitle={subtitle ?? 'قد يكون تم حذف الإعلان أو أن الرابط غير صحيح أو انتهت صلاحيته.'}
          actionLabel="الرجوع للرئيسية"
          onAction={handleBack}
          secondaryActionLabel={onRetry ? 'إعادة المحاولة' : undefined}
          onSecondaryAction={onRetry}
        />
      </StateRoot>
    )
  }

  const { testID, icon, color } = FAILURES[kind]
  return (
    <StateRoot testID={testID}>
      <EmptyState
        icon={icon}
        iconType="ionicons"
        iconColor={color}
        title={title ?? DETAIL_STATE_TEXTS[kind].title}
        subtitle={subtitle ?? DETAIL_STATE_TEXTS[kind].text}
        actionLabel={onRetry ? 'إعادة المحاولة' : undefined}
        onAction={onRetry}
        secondaryActionLabel="الرجوع"
        onSecondaryAction={handleBack}
      />
    </StateRoot>
  )
}

const s = StyleSheet.create({
  loadingRoot: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    minHeight: 400,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.space6,
  },
})
