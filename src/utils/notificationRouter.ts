import { router, type Href } from 'expo-router'

export type NotificationRoute = Href

export interface NavigateFromNotificationOptions {
  /** When false, do not push `/profile/notifications` if no route matched (prevents self-stacking when already on the list). Defaults to true. */
  fallbackToList?: boolean
}

type NotificationData = {
  entityType?: string
  entityId?: string
  roomId?: string
  listingId?: string
  conversationId?: string
  jobId?: string
  applicationId?: string
  requestId?: string
  bookingId?: string
  reportId?: string
  openCount?: number
  targetType?: string
  reason?: string
}

/**
 * Single source of truth for "where does tapping this notification go".
 * Used by BOTH the OS push-tap handler (app/_layout.tsx) and the
 * in-app notifications list (app/profile/notifications.tsx) — keep
 * these two callers in sync by always going through this function,
 * never duplicating routing logic in either caller.
 */
export function routeForNotification(
  data: NotificationData | undefined
): NotificationRoute | null {
  if (!data) return null

  // Legacy/explicit fields take priority where present — these are
  // still sent by some notification types alongside entityType
  if (typeof data.openCount === 'number' && data.openCount > 1) return '/admin/reports'
  if (data.reportId) {
    return { pathname: '/admin/reports/[id]', params: { id: data.reportId } }
  }
  if (data.roomId) return { pathname: '/chat/[id]', params: { id: data.roomId } }
  if (data.conversationId) return { pathname: '/chat/[id]', params: { id: data.conversationId } }
  if (data.jobId) return null
  if (data.applicationId) return null
  if (data.requestId) return null
  if (data.bookingId) return null
  if (data.listingId) return routeForListingEntity(data.entityType, data.listingId)

  // Fall back to the normalized entityType/entityId pair
  if (data.entityType && data.entityId) {
    switch (data.entityType) {
      case 'ROOM':
        return { pathname: '/chat/[id]', params: { id: data.entityId } }
      case 'JOB':
      case 'JOB_APPLICATION':
      case 'TRANSPORT_REQUEST':
      case 'TRANSPORT_BOOKING':
        return null
      default:
        return routeForListingEntity(data.entityType, data.entityId)
    }
  }

  return null
}

/**
 * Maps listing-type entityTypes to their detail screen route.
 * Route segments verified against actual app/ folder structure:
 *   app/buses/[id].tsx               → /buses/:id
 *   app/equipment/[id].tsx           → /equipment/:id
 *   app/equipment/operators/[id].tsx → /equipment/operators/:id
 *   app/parts/[id].tsx               → /parts/:id
 *   app/services/[id].tsx            → /services/:id
 *   app/cars/[id].tsx                → /cars/:id      (LISTING = Cars)
 *   app/listings/[id].tsx            → /listings/:id  (fallback for unknown types)
 */
function routeForListingEntity(entityType: string | undefined, id: string): Href {
  switch (entityType) {
    case 'BUS_LISTING':
      return { pathname: '/buses/[id]', params: { id } }
    case 'EQUIPMENT_LISTING':
      return { pathname: '/equipment/[id]', params: { id } }
    case 'OPERATOR_LISTING':
      return { pathname: '/equipment/operators/[id]', params: { id } }
    case 'SPARE_PART':
      return { pathname: '/parts/[id]', params: { id } }
    case 'CAR_SERVICE':
      return { pathname: '/services/[id]', params: { id } }
    case 'LISTING':
      return { pathname: '/cars/[id]', params: { id } }
    default:
      return { pathname: '/listings/[id]', params: { id } }
  }
}

/**
 * Navigates using the router above. If nothing matches, falls back to
 * the notifications list screen instead of doing nothing silently —
 * a notification that goes nowhere should never look "broken" to the
 * user, it should at least land somewhere relevant.
 */
export function navigateFromNotification(
  data: NotificationData | undefined,
  options?: NavigateFromNotificationOptions
) {
  const path = routeForNotification(data)
  if (!path) {
    if (options?.fallbackToList === false) return
    router.push('/profile/notifications')
    return
  }
  router.push(path)
}
