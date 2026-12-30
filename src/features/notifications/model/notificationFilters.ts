import { FEATURES } from '../../../constants/features'

export type NotificationFilterKey = 'all' | 'unread' | 'messages' | 'listings' | 'payments' | 'approvals' | 'alerts' | 'system'

/** What the server is asked for: the types of a group, or only what is unread. */
interface NotificationQuery {
  type?: string
  filter?: 'unread'
}

interface NotificationFilter {
  key: NotificationFilterKey
  label: string
  query: NotificationQuery
}

const ofTypes = (...types: string[]): NotificationQuery => ({ type: types.join(',') })

/** Sent about jobs and transport: listed with the listings once the app shows those sections. */
const JOB_TYPES = [
  'JOB_APPLICATION',
  'JOB_APPLICATION_ACCEPTED',
  'JOB_APPLICATION_REJECTED',
  'JOB_APPLICATION_WITHDRAWN',
  'JOB_RECOMMENDATION',
]
const TRANSPORT_TYPES = [
  'TRANSPORT_QUOTE_RECEIVED',
  'TRANSPORT_QUOTE_ACCEPTED',
  'TRANSPORT_QUOTE_REJECTED',
  'TRANSPORT_QUOTE_WITHDRAWN',
  'TRANSPORT_BOOKING_CONFIRMED',
  'TRANSPORT_BOOKING_STARTED',
  'TRANSPORT_BOOKING_COMPLETED',
  'TRANSPORT_BOOKING_CANCELLED',
  'TRANSPORT_REQUEST_CLOSED',
  'TRANSPORT_REQUEST_CANCELLED',
  'TRANSPORT_REQUEST_EXPIRED',
  'TRANSPORT_REQUEST_NEW',
  'TRANSPORT_REQUEST_UPDATED',
]

export const NOTIFICATION_FILTERS: readonly NotificationFilter[] = [
  { key: 'all', label: 'الكل', query: {} },
  { key: 'unread', label: 'غير مقروءة', query: { filter: 'unread' } },
  { key: 'messages', label: 'رسائل', query: ofTypes('MESSAGE') },
  {
    key: 'listings',
    label: 'إعلانات',
    query: ofTypes(
      'LISTING_CREATED',
      'LISTING_UPDATED',
      'LISTING_SOLD',
      'LISTING_DELETED',
      'LISTING_STATUS_CHANGED',
      'LISTING_FAVORITED',
      'PRICE_DROP',
      'FEATURED_EXPIRED',
      ...(FEATURES.JOBS_ENABLED ? JOB_TYPES : []),
      ...(FEATURES.TRANSPORT_ENABLED ? TRANSPORT_TYPES : []),
    ),
  },
  ...(FEATURES.PAYMENTS_ENABLED
    ? [{ key: 'payments' as const, label: 'مدفوعات', query: ofTypes('PAYMENT_SUCCESS', 'SUBSCRIPTION_ACTIVATED') }]
    : []),
  { key: 'approvals', label: 'موافقات', query: ofTypes('OPERATOR_DELETION_APPROVED', 'OPERATOR_DELETION_REJECTED') },
  { key: 'alerts', label: 'تنبيهات', query: ofTypes('REVIEW_RECEIVED', 'REVIEW_REMINDER') },
  { key: 'system', label: 'نظام', query: ofTypes('SYSTEM') },
]

export function notificationQueryOf(key: NotificationFilterKey): NotificationQuery {
  return NOTIFICATION_FILTERS.find((filter) => filter.key === key)?.query ?? {}
}
