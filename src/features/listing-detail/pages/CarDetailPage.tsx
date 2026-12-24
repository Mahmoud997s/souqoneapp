import React, { useMemo } from 'react'
import { useRouter } from 'expo-router'
import { useCarDetail } from '../../../hooks/listing-detail/useCarDetail'
import { useOwnerActions } from '../../../hooks/listing-detail/useOwnerActions'
import { startEdit } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import { cardPreviewOf } from '../../../store/cardPreviewStore'
import { getDetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'
import { DetailPage } from '../components/DetailPage'
import { DetailSkeletonPage } from '../components/states/DetailSkeletonPage'
import { DetailStatePage } from '../components/states/DetailStatePage'
import { useGoBack } from '../hooks/useDetailActions'
import { buildDetailPage } from '../model/buildDetailPage'
import { detailFailureOf } from '../model/detailStatus'
import { CAR_BROWSE_ROUTE, carContent } from '../model/sections/carContent'

export function CarDetailPage({ id }: { id: string }) {
  const router = useRouter()
  const goBack = useGoBack()
  const viewerId = useAuthStore((s) => s.user?.id)
  const { state, vm, raw, refetch, isRefetchError, error } = useCarDetail(id)
  const { actions, busyAction, run } = useOwnerActions(vm)
  const content = useMemo(() => (vm && raw ? carContent(vm, raw) : null), [vm, raw])
  const page = useMemo(() => (content ? buildDetailPage(content, viewerId, new Date()) : null), [content, viewerId])

  if (page && raw) {
    const edit = (step?: 'images') => router.push(startEdit('LISTING', raw, step))
    return (
      <DetailPage page={page} owner={{ actions, busyAction, run, edit }} refetch={refetch} isRefetchError={isRefetchError} />
    )
  }
  if (state === 'loading') return <DetailSkeletonPage preview={cardPreviewOf(id)} />
  return (
    <DetailStatePage
      // An ad that was read but is not for this reader is as good as gone.
      failure={content ? 'notFound' : detailFailureOf(state === 'notFound' ? 'notFound' : getDetailErrorKind(error))}
      section="car"
      browseRoute={CAR_BROWSE_ROUTE}
      onRetry={refetch}
      onBack={goBack}
    />
  )
}
