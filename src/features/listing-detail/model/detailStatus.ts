import { LISTING_STATUS_LABELS } from '../../../constants/listingStatus'
import type { BaseDetailViewModel } from '../../../types/listingDetail.types'
import type { DetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'
import type { Notice } from './detailPage.types'
import { monthsText } from './months'

type Status = BaseDetailViewModel['status']

/** An ad is on offer, still readable but done with, or not for the public at all. */
export type DetailAvailability = 'open' | 'closed' | 'unavailable'

const STALE_AFTER_MONTHS = 6

const CLOSED_LABEL: Partial<Record<Status, string>> = {
  SOLD: 'تم البيع',
  RENTED: 'تم التأجير',
}

export function detailAvailability(status: Status, hiddenByModeration: boolean): DetailAvailability {
  if (hiddenByModeration) return 'unavailable'
  if (status === 'ACTIVE') return 'open'
  return CLOSED_LABEL[status] ? 'closed' : 'unavailable'
}

export function closedLabelOf(status: Status): string | null {
  return CLOSED_LABEL[status] ?? null
}

/** Whole months since the ad was posted: the day it last changed moves with every view. */
export function monthsSince(createdAt: string | null, now: Date): number {
  if (!createdAt) return 0
  const from = new Date(createdAt)
  const months = (now.getFullYear() - from.getFullYear()) * 12 + now.getMonth() - from.getMonth()
  return now.getDate() < from.getDate() ? months - 1 : months
}

function staleNotice(months: number, isOwner: boolean): Notice {
  return isOwner
    ? { tone: 'warning', title: `إعلانك منشور منذ ${monthsText(months)}`, text: 'راجع السعر والبيانات حتى يبقى إعلانك دقيقاً.' }
    : { tone: 'warning', title: `إعلان منشور منذ ${monthsText(months)}`, text: 'قد يكون السعر أو التوفر تغيّر، تأكد من المعلن أولاً.' }
}

/**
 * What the top of the page says about where the ad stands, if anything. The owner reads the status in
 * their own strip, so they are only told when others cannot see the ad at all.
 */
export function detailNotice(status: Status, createdAt: string | null, isOwner: boolean, now: Date): Notice | null {
  const closed = closedLabelOf(status)
  if (closed) {
    if (isOwner) return null
    return { tone: 'warning', title: 'هذا الإعلان لم يعد متاحاً', text: `${closed}. يمكنك تصفح إعلانات مشابهة بالأسفل.` }
  }
  if (status !== 'ACTIVE') {
    if (!isOwner) return null
    return { tone: 'warning', title: 'إعلانك لا يظهر للآخرين', text: `حالته الآن: ${LISTING_STATUS_LABELS[status]}.` }
  }
  const months = monthsSince(createdAt, now)
  return months >= STALE_AFTER_MONTHS ? staleNotice(months, isOwner) : null
}

export type DetailFailure = 'notFound' | 'offline' | 'timeout' | 'serverError' | 'error'

/** Which page stands in place of an ad that could not be read. */
export function detailFailureOf(kind: DetailErrorKind): DetailFailure {
  return kind === 'notFound' || kind === 'offline' || kind === 'timeout' || kind === 'serverError' ? kind : 'error'
}
