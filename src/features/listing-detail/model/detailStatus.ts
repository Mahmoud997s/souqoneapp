import type { BaseDetailViewModel } from '../../../types/listingDetail.types'
import type { DetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'
import type { Notice } from './detailPage.types'

type Status = BaseDetailViewModel['status']

/** An ad is on offer, still readable but done with, or not for the public at all. */
export type DetailAvailability = 'open' | 'closed' | 'unavailable'

const STALE_AFTER_MONTHS = 6

const CLOSED_TEXT: Partial<Record<Status, string>> = {
  SOLD: 'تم بيع هذا الإعلان',
  RENTED: 'تم تأجير هذا الإعلان',
}

const OWNER_UNAVAILABLE_TEXT: Partial<Record<Status, string>> = {
  DRAFT: 'إعلانك مسودة ولا يظهر للآخرين',
  ARCHIVED: 'إعلانك مؤرشف ولا يظهر للآخرين',
  SUSPENDED: 'إعلانك موقوف ولا يظهر للآخرين',
}

export function detailAvailability(status: Status, hiddenByModeration: boolean): DetailAvailability {
  if (hiddenByModeration) return 'unavailable'
  if (status === 'ACTIVE') return 'open'
  return CLOSED_TEXT[status] ? 'closed' : 'unavailable'
}

/** Counted from the day the ad was posted: the day it last changed moves with every view. */
export function isStale(createdAt: string | null, now: Date): boolean {
  if (!createdAt) return false
  const limit = new Date(now)
  limit.setMonth(limit.getMonth() - STALE_AFTER_MONTHS)
  return new Date(createdAt) < limit
}

/** What the top of the page says about where the ad stands, if anything. */
export function detailNotice(status: Status, createdAt: string | null, isOwner: boolean, now: Date): Notice | null {
  const closed = CLOSED_TEXT[status]
  if (closed) return { tone: 'closed', text: closed }
  const unavailable = isOwner ? OWNER_UNAVAILABLE_TEXT[status] : undefined
  if (unavailable) return { tone: 'warning', text: unavailable }
  if (status !== 'ACTIVE' || !isStale(createdAt, now)) return null
  const text = isOwner
    ? 'مضى على إعلانك أكثر من 6 أشهر، راجع بياناته وسعره'
    : 'نُشر هذا الإعلان قبل أكثر من 6 أشهر، تأكد من توفره قبل أي اتفاق'
  return { tone: 'warning', text }
}

export type DetailFailure = 'notFound' | 'offline' | 'timeout' | 'serverError' | 'error'

/** Which page stands in place of an ad that could not be read. */
export function detailFailureOf(kind: DetailErrorKind): DetailFailure {
  return kind === 'notFound' || kind === 'offline' || kind === 'timeout' || kind === 'serverError' ? kind : 'error'
}
