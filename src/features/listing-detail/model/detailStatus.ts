import { LISTING_STATUS_LABELS } from '../../../constants/listingStatus'
import type { BaseDetailViewModel } from '../../../types/listingDetail.types'
import type { DetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'
import type { Notice } from './detailPage.types'
import type { DetailSubject } from './detailSection'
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

/** A request that was answered: the server calls it sold, the reader does not. */
export function isMetRequest(status: Status, isRequest: boolean): boolean {
  return isRequest && status === 'SOLD'
}

export function closedLabelOf(status: Status, isRequest: boolean): string | null {
  if (isMetRequest(status, isRequest)) return 'تم إغلاق الإعلان'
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

/** What a notice is written from. */
export interface NoticeSource {
  status: Status
  createdAt: string | null
  isRequest: boolean
  subject: DetailSubject
}

function closedNotice({ status, isRequest }: NoticeSource): Notice | null {
  const closed = closedLabelOf(status, isRequest)
  if (!closed) return null
  const how = isMetRequest(status, isRequest) ? 'تم إغلاق الطلب من قِبل المعلن' : closed
  return { tone: 'warning', title: 'هذا الإعلان لم يعد متاحاً', text: `${how}. يمكنك تصفح إعلانات مشابهة بالأسفل.` }
}

/**
 * What the top of the page says about where the ad stands, if anything. The owner reads the status in
 * their own strip, so they are only told when others cannot see the ad at all.
 */
export function detailNotice(source: NoticeSource, isOwner: boolean, now: Date): Notice | null {
  const { status, createdAt, subject } = source
  if (CLOSED_LABEL[status]) return isOwner ? null : closedNotice(source)
  if (status !== 'ACTIVE') {
    if (!isOwner) return null
    return { tone: 'warning', title: `${subject.ownNoun} لا يظهر للآخرين`, text: `حالته الآن: ${LISTING_STATUS_LABELS[status]}.` }
  }
  if (!subject.agesOut) return null
  const months = monthsSince(createdAt, now)
  return months >= STALE_AFTER_MONTHS ? staleNotice(months, isOwner) : null
}

export type DetailFailure = 'notFound' | 'offline' | 'timeout' | 'serverError' | 'error'

/** Which page stands in place of an ad that could not be read. */
export function detailFailureOf(kind: DetailErrorKind): DetailFailure {
  return kind === 'notFound' || kind === 'offline' || kind === 'timeout' || kind === 'serverError' ? kind : 'error'
}
