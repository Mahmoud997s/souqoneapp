import React, { useMemo } from 'react'
import { useAuthStore } from '../../../store/authStore'
import { cardPreviewOf } from '../../../store/cardPreviewStore'
import { getDetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'
import { useGoBack, type OwnerControls } from '../hooks/useDetailActions'
import { buildDetailPage } from '../model/buildDetailPage'
import type { DetailSection } from '../model/detailSection'
import { detailFailureOf } from '../model/detailStatus'
import type { SectionContent } from '../model/sectionContent.types'
import { DetailPage } from './DetailPage'
import { DetailSkeletonPage } from './states/DetailSkeletonPage'
import { DetailStatePage } from './states/DetailStatePage'

export interface DetailScreenProps {
  id: string
  /** What the section's read of the ad says about how it went. */
  read: { state: string; refetch: () => Promise<unknown>; isRefetchError: boolean; error: unknown }
  /** Null until the ad is read. */
  content: SectionContent | null
  owner: OwnerControls
  kind: DetailSection
}

/** The ad's page, its skeleton while it is read, or what stands in its place when it cannot be shown. */
export function DetailScreen({ id, read, content, owner, kind }: DetailScreenProps) {
  const goBack = useGoBack()
  const viewerId = useAuthStore((s) => s.user?.id)
  const page = useMemo(() => (content ? buildDetailPage(content, viewerId, new Date()) : null), [content, viewerId])

  if (page) {
    return <DetailPage page={page} owner={owner} refetch={read.refetch} isRefetchError={read.isRefetchError} />
  }
  if (read.state === 'loading') return <DetailSkeletonPage kind={kind} preview={cardPreviewOf(id)} onBack={goBack} />
  return (
    <DetailStatePage
      // An ad that was read but is not for this reader is as good as gone.
      failure={content ? 'notFound' : detailFailureOf(read.state === 'notFound' ? 'notFound' : getDetailErrorKind(read.error))}
      kind={kind}
      onRetry={read.refetch}
      onBack={goBack}
    />
  )
}
