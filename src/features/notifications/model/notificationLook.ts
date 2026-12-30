import type { ComponentProps } from 'react'
import type { Ionicons } from '@expo/vector-icons'

interface NotificationLook {
  icon: ComponentProps<typeof Ionicons>['name']
  /** Red for what takes something away or warns. */
  tone: 'primary' | 'error'
}

const look = (icon: NotificationLook['icon'], tone: NotificationLook['tone'] = 'primary'): NotificationLook => ({
  icon,
  tone,
})

const LOOKS: Record<string, NotificationLook> = {
  LISTING_CREATED: look('add-circle-outline'),
  LISTING_UPDATED: look('refresh-circle-outline'),
  LISTING_SOLD: look('bag-check-outline'),
  LISTING_DELETED: look('trash-outline', 'error'),
  LISTING_STATUS_CHANGED: look('swap-horizontal-outline'),
  LISTING_FAVORITED: look('heart-outline'),
  PRICE_DROP: look('pricetag-outline'),
  MESSAGE: look('chatbubble-ellipses-outline'),
  PAYMENT_SUCCESS: look('card-outline'),
  SUBSCRIPTION_ACTIVATED: look('card-outline'),
  REVIEW_RECEIVED: look('star-outline'),
  REVIEW_REMINDER: look('star-outline'),
  OPERATOR_DELETION_APPROVED: look('checkmark-circle-outline'),
  OPERATOR_DELETION_REJECTED: look('close-circle-outline', 'error'),
  SYSTEM: look('notifications-outline'),
  // Older notifications, sent in lower case.
  LISTING: look('megaphone-outline'),
  PAYMENT: look('card-outline'),
  APPROVAL: look('checkmark-circle-outline'),
  WARNING: look('warning-outline', 'error'),
}

export function notificationLook(type?: string | null): NotificationLook {
  return LOOKS[(type ?? '').trim().toUpperCase()] ?? LOOKS.SYSTEM
}

export function cleanNotificationTitle(title?: string | null): string {
  if (!title) return ''
  return title.replace(/\u2705\uFE0F?/g, '').replace(/\s{2,}/g, ' ').trim()
}
