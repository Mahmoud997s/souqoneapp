import React from 'react'
import { View, StyleSheet, StatusBar } from 'react-native'
import { useIsFocused } from 'expo-router'
import { router } from 'expo-router'
import { QueryClientContext } from '@tanstack/react-query'
import { invalidateSearchCaches } from '../../hooks/searchQueryKeys'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { EmptyState } from '../ui/EmptyState'
import { DetailSkeleton } from './DetailSkeleton'

export type DetailStateKind =
  | 'loading'
  | 'error'
  | 'notFound'
  | 'offline'
  | 'timeout'
  | 'serverError'

export interface DetailStatesProps {
  kind: DetailStateKind
  onRetry?: () => void
  onBack?: () => void
  title?: string
  subtitle?: string
  actionLabel?: string
  secondaryActionLabel?: string
  fallbackReducedMotion?: boolean
}

/** A message page (not found, offline, error): white, so the status bar is dark while the page is shown. */
function StateRoot({ testID, children }: { testID: string; children: React.ReactNode }) {
  const focused = useIsFocused()
  return (
    <View style={s.centerContainer} testID={testID}>
      {focused ? <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent /> : null}
      {children}
    </View>
  )
}

/**
 * DetailStates
 * Full-page presentational states for loading, error, notFound, offline, timeout, and serverError scenarios.
 * Loading renders DetailSkeleton with accessible label and busy state; its brand bar sets the status bar.
 * Error scenarios reuse EmptyState design primitive with accessible min 44x44 retry controls.
 */
export function DetailStates({
  kind,
  onRetry,
  onBack,
  title,
  subtitle,
  actionLabel,
  secondaryActionLabel,
  fallbackReducedMotion,
}: DetailStatesProps) {
  const handleBack = onBack ?? (() => router.back())

  // A listing that resolves to not-found must not stay in cached search results (D-451 §7).
  // Read the client from context (not useQueryClient) so the state still renders without a provider.
  const queryClient = React.useContext(QueryClientContext)
  React.useEffect(() => {
    if (kind === 'notFound' && queryClient) {
      void invalidateSearchCaches(queryClient)
    }
  }, [kind, queryClient])

  if (kind === 'loading') {
    return (
      <View
        style={s.loadingRoot}
        testID="detail-state-loading"
        accessibilityLabel="جاري التحميل"
        accessibilityState={{ busy: true }}
      >
        <DetailSkeleton onBack={handleBack} fallbackReducedMotion={fallbackReducedMotion} />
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
          actionLabel={actionLabel ?? 'الرجوع للرئيسية'}
          onAction={handleBack}
          secondaryActionLabel={onRetry ? (secondaryActionLabel ?? 'إعادة المحاولة') : undefined}
          onSecondaryAction={onRetry}
        />
      </StateRoot>
    )
  }

  if (kind === 'offline') {
    return (
      <StateRoot testID="detail-state-offline">
        <EmptyState
          icon="cloud-offline-outline"
          iconType="ionicons"
          iconColor={Colors.warning}
          title={title ?? 'لا يوجد اتصال بالإنترنت'}
          subtitle={subtitle ?? 'يرجى التأكد من اتصال هاتفك بالإنترنت ثم إعادة المحاولة.'}
          actionLabel={onRetry ? (actionLabel ?? 'إعادة المحاولة') : undefined}
          onAction={onRetry}
          secondaryActionLabel={secondaryActionLabel ?? 'الرجوع'}
          onSecondaryAction={handleBack}
        />
      </StateRoot>
    )
  }

  if (kind === 'timeout') {
    return (
      <StateRoot testID="detail-state-timeout">
        <EmptyState
          icon="time-outline"
          iconType="ionicons"
          iconColor={Colors.warning}
          title={title ?? 'انتهت مهلة الاتصال'}
          subtitle={subtitle ?? 'استغرق الخادم وقتاً أطول من المعتاد للاستجابة. يرجى إعادة المحاولة.'}
          actionLabel={onRetry ? (actionLabel ?? 'إعادة المحاولة') : undefined}
          onAction={onRetry}
          secondaryActionLabel={secondaryActionLabel ?? 'الرجوع'}
          onSecondaryAction={handleBack}
        />
      </StateRoot>
    )
  }

  if (kind === 'serverError') {
    return (
      <StateRoot testID="detail-state-server-error">
        <EmptyState
          icon="server-outline"
          iconType="ionicons"
          iconColor={Colors.error}
          title={title ?? 'خطأ في الخادم'}
          subtitle={subtitle ?? 'حدث خطأ غير متوقع في استجابة الخادم. نعمل على حل المشكلة، يرجى المحاولة مرة أخرى.'}
          actionLabel={onRetry ? (actionLabel ?? 'إعادة المحاولة') : undefined}
          onAction={onRetry}
          secondaryActionLabel={secondaryActionLabel ?? 'الرجوع'}
          onSecondaryAction={handleBack}
        />
      </StateRoot>
    )
  }

  return (
    <StateRoot testID="detail-state-error">
      <EmptyState
        icon="alert-circle-outline"
        iconType="ionicons"
        iconColor={Colors.error}
        title={title ?? 'تعذر تحميل الإعلان'}
        subtitle={subtitle ?? 'حدث خطأ غير متوقع أثناء جلب بيانات الإعلان. يرجى المحاولة مرة أخرى.'}
        actionLabel={onRetry ? (actionLabel ?? 'إعادة المحاولة') : undefined}
        onAction={onRetry}
        secondaryActionLabel={secondaryActionLabel ?? 'الرجوع'}
        onSecondaryAction={handleBack}
      />
    </StateRoot>
  )
}

const s = StyleSheet.create({
  loadingRoot: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  centerContainer: {
    flex: 1,
    minHeight: 400,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.space6,
    backgroundColor: Colors.surface,
  },
})
