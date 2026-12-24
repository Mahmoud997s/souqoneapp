import type { Ionicons } from '@expo/vector-icons'

// Canonical owner action IDs across Cars, Buses, Equipment, and Operators
export type OwnerActionId =
  | 'edit'
  | 'delete'
  | 'markSold'
  | 'markRented'
  | 'archive'
  | 'pause'       // RENTAL "إيقاف مؤقت"
  | 'stopSearch'  // WANTED "إيقاف البحث"
  | 'restore'
  | 'submit'
  | 'toggleAvailability' // operators: the owner's "available for work" switch
  | 'cancelDeletion' // operators: takes the deletion request back

export interface OwnerAction {
  id: OwnerActionId
  label: string
  tone: 'primary' | 'danger' | 'neutral'
  icon: keyof typeof Ionicons.glyphMap
  requiresConfirm: boolean
  confirmTitle?: string
  confirmMessage?: string
  confirmLabel?: string
  /** Says no to the confirmation; 'إلغاء' unless the action itself is a cancel. */
  cancelLabel?: string
}

export type OwnerBusyAction = OwnerActionId | 'manageStatus' | null

/** What the cars endpoint calls a status change. */
export type CarListingStatusAction = 'submit' | 'mark-sold' | 'archive' | 'restore'
