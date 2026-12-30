/** Every type the server can send belongs to one filter, and no filter asks for a type the server refuses. */

/** `enum NotificationType` in the server's schema. Its type filter refuses any other name. */
const SERVER_TYPES = [
  'MESSAGE',
  'LISTING_SOLD',
  'LISTING_FAVORITED',
  'PRICE_DROP',
  'SYSTEM',
  'JOB_APPLICATION',
  'JOB_APPLICATION_ACCEPTED',
  'JOB_APPLICATION_REJECTED',
  'REVIEW_RECEIVED',
  'PAYMENT_SUCCESS',
  'SUBSCRIPTION_ACTIVATED',
  'FEATURED_EXPIRED',
  'LISTING_CREATED',
  'LISTING_UPDATED',
  'LISTING_DELETED',
  'LISTING_STATUS_CHANGED',
  'JOB_RECOMMENDATION',
  'JOB_APPLICATION_WITHDRAWN',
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
  'REVIEW_REMINDER',
  'OPERATOR_DELETION_APPROVED',
  'OPERATOR_DELETION_REJECTED',
]
/** Of sections the app does not show today: they stand under الكل and غير مقروءة only. */
const HIDDEN_TODAY = /^(JOB_|TRANSPORT_|PAYMENT_|SUBSCRIPTION_)/

/** The types the filters ask for, with every optional section shown or hidden. */
function filteredTypes(isShown: boolean): string[] {
  let filters: typeof import('../../features/notifications/model/notificationFilters').NOTIFICATION_FILTERS = []
  jest.isolateModules(() => {
    jest.doMock('../../constants/features', () => ({
      FEATURES: { PAYMENTS_ENABLED: isShown, JOBS_ENABLED: isShown, TRANSPORT_ENABLED: isShown },
    }))
    filters = require('../../features/notifications/model/notificationFilters').NOTIFICATION_FILTERS
  })
  return filters.flatMap(({ query }) => query.type?.split(',') ?? [])
}

describe('notification filters and the server’s types', () => {
  it('put every type under exactly one filter once all sections are shown', () => {
    expect(filteredTypes(true).sort()).toEqual([...SERVER_TYPES].sort())
  })

  it('leave out only the hidden sections’ types today', () => {
    expect(filteredTypes(false).sort()).toEqual(SERVER_TYPES.filter((type) => !HIDDEN_TODAY.test(type)).sort())
  })
})
