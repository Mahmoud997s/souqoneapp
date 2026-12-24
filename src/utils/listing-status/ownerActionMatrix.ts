import type { CarListingStatusAction, OwnerAction, OwnerActionId } from '../../types/ownerActions.types'
import type { ListingStatus } from '../listing-detail/listingStatus'
import type { DealType } from '../../constants/options/dealType'
import { OPERATOR_DELETION_REQUEST_CONFIRM, operatorAvailabilityLabel } from '../../constants/operators'

export type { OwnerAction, OwnerActionId, ListingStatus }

const GENERIC_STATUS_CONFIRM = 'هل أنت متأكد من تغيير حالة الإعلان؟'
const GENERIC_CONFIRM_TITLE = 'تأكيد الإجراء'
const GENERIC_CONFIRM_LABEL = 'تأكيد'

export const OWNER_STATUS_TARGET: Partial<
  Record<OwnerActionId, 'SOLD' | 'RENTED' | 'ARCHIVED' | 'ACTIVE'>
> = {
  markSold: 'SOLD',
  markRented: 'RENTED',
  archive: 'ARCHIVED',
  pause: 'ARCHIVED',
  stopSearch: 'ARCHIVED',
  restore: 'ACTIVE',
  submit: 'ACTIVE',
}

export const CAR_STATUS_ACTION: Partial<
  Record<OwnerActionId, CarListingStatusAction>
> = {
  markSold: 'mark-sold',
  archive: 'archive',
  pause: 'archive',
  stopSearch: 'archive',
  restore: 'restore',
  submit: 'submit',
}

const EDIT_ACTION: OwnerAction = {
  id: 'edit',
  label: 'تعديل',
  tone: 'primary',
  icon: 'create-outline',
  requiresConfirm: false,
}

const MARK_SOLD_ACTION: OwnerAction = {
  id: 'markSold',
  label: 'تعليم كمباع',
  tone: 'primary',
  icon: 'checkmark-circle-outline',
  requiresConfirm: true,
  confirmTitle: 'تأكيد البيع',
  confirmMessage:
    'هل أنت متأكد من تعليم هذا الإعلان كمباع؟ لا يمكن التراجع عن هذا الإجراء لاحقاً.',
  confirmLabel: GENERIC_CONFIRM_LABEL,
}

const ARCHIVE_ACTION: OwnerAction = {
  id: 'archive',
  label: 'أرشفة',
  tone: 'neutral',
  icon: 'archive-outline',
  requiresConfirm: true,
  confirmTitle: GENERIC_CONFIRM_TITLE,
  confirmMessage: GENERIC_STATUS_CONFIRM,
  confirmLabel: GENERIC_CONFIRM_LABEL,
}

const PAUSE_ACTION: OwnerAction = {
  id: 'pause',
  label: 'إيقاف مؤقت',
  tone: 'neutral',
  icon: 'pause-circle-outline',
  requiresConfirm: true,
  confirmTitle: GENERIC_CONFIRM_TITLE,
  confirmMessage: GENERIC_STATUS_CONFIRM,
  confirmLabel: GENERIC_CONFIRM_LABEL,
}

const STOP_SEARCH_ACTION: OwnerAction = {
  id: 'stopSearch',
  label: 'إيقاف البحث',
  tone: 'neutral',
  icon: 'stop-circle-outline',
  requiresConfirm: true,
  confirmTitle: GENERIC_CONFIRM_TITLE,
  confirmMessage: GENERIC_STATUS_CONFIRM,
  confirmLabel: GENERIC_CONFIRM_LABEL,
}

const RESTORE_ARCHIVED_ACTION: OwnerAction = {
  id: 'restore',
  label: 'استعادة',
  tone: 'primary',
  icon: 'refresh-outline',
  requiresConfirm: true,
  confirmTitle: GENERIC_CONFIRM_TITLE,
  confirmMessage: GENERIC_STATUS_CONFIRM,
  confirmLabel: GENERIC_CONFIRM_LABEL,
}

const SUBMIT_DRAFT_ACTION: OwnerAction = {
  id: 'submit',
  label: 'نشر',
  tone: 'primary',
  icon: 'send-outline',
  requiresConfirm: true,
  confirmTitle: GENERIC_CONFIRM_TITLE,
  confirmMessage: 'هل أنت متأكد من نشر هذا الإعلان؟',
  confirmLabel: 'نشر',
}

const DELETE_ACTION: OwnerAction = {
  id: 'delete',
  label: 'حذف',
  tone: 'danger',
  icon: 'trash-outline',
  requiresConfirm: true,
  confirmTitle: 'حذف الإعلان',
  confirmMessage: 'هل أنت متأكد من رغبتك في حذف هذا الإعلان نهائياً؟',
  confirmLabel: 'حذف',
}

/** The server refuses an edit to a SOLD or SUSPENDED listing in every section. */
function editUnlessClosed(status: ListingStatus): OwnerAction[] {
  return status === 'SOLD' || status === 'SUSPENDED' ? [] : [{ ...EDIT_ACTION }]
}

export function buildCarOwnerActions(
  status: ListingStatus,
  dealType: DealType
): OwnerAction[] {
  const actions = editUnlessClosed(status)

  if (status === 'ACTIVE') {
    if (dealType === 'RENTAL') {
      actions.push({ ...PAUSE_ACTION })
    } else if (dealType === 'WANTED') {
      actions.push({ ...STOP_SEARCH_ACTION })
    } else {
      actions.push({ ...MARK_SOLD_ACTION })
      actions.push({ ...ARCHIVE_ACTION })
    }
  } else if (status === 'ARCHIVED') {
    actions.push({ ...RESTORE_ARCHIVED_ACTION })
  } else if (status === 'DRAFT') {
    actions.push({ ...SUBMIT_DRAFT_ACTION })
  }

  actions.push({ ...DELETE_ACTION })

  return actions
}

export function buildBusOwnerActions(
  status: ListingStatus,
  dealType: DealType
): OwnerAction[] {
  const actions = editUnlessClosed(status)

  if (status === 'ACTIVE') {
    if (dealType === 'RENTAL') {
      actions.push({
        id: 'markRented',
        label: 'تعليم كمؤجر',
        tone: 'primary',
        icon: 'checkmark-circle-outline',
        requiresConfirm: true,
        confirmTitle: 'تأكيد الإيجار',
        confirmMessage:
          'هل أنت متأكد من تعليم هذه الحافلة كمؤجرة؟ يمكنك إعادة تفعيلها لاحقاً.',
        confirmLabel: GENERIC_CONFIRM_LABEL,
      })
      actions.push({ ...PAUSE_ACTION })
    } else {
      actions.push({ ...MARK_SOLD_ACTION })
      actions.push({ ...ARCHIVE_ACTION })
    }
  } else if (status === 'ARCHIVED') {
    actions.push({ ...RESTORE_ARCHIVED_ACTION })
  } else if (status === 'RENTED' && dealType === 'RENTAL') {
    actions.push({
      id: 'restore',
      label: 'إعادة إتاحة للإيجار',
      tone: 'primary',
      icon: 'refresh-outline',
      requiresConfirm: true,
      confirmTitle: GENERIC_CONFIRM_TITLE,
      confirmMessage: 'هل أنت متأكد من إعادة إتاحة هذه الحافلة للإيجار؟',
      confirmLabel: GENERIC_CONFIRM_LABEL,
    })
  } else if (status === 'DRAFT') {
    actions.push({ ...SUBMIT_DRAFT_ACTION })
  }

  actions.push({ ...DELETE_ACTION })

  return actions
}

export function buildEquipmentOwnerActions(
  status: ListingStatus,
  dealType?: DealType
): OwnerAction[] {
  const actions = editUnlessClosed(status)

  if (status === 'ACTIVE') {
    if (dealType === 'RENTAL') {
      actions.push({
        id: 'markRented',
        label: 'تعليم كمؤجر',
        tone: 'primary',
        icon: 'checkmark-circle-outline',
        requiresConfirm: true,
        confirmTitle: 'تأكيد الإيجار',
        confirmMessage:
          'هل أنت متأكد من تعليم هذه المعدة كمؤجرة؟ يمكنك إعادة تفعيلها لاحقاً.',
        confirmLabel: GENERIC_CONFIRM_LABEL,
      })
      actions.push({ ...PAUSE_ACTION })
    } else if (dealType === 'WANTED') {
      actions.push({ ...STOP_SEARCH_ACTION })
    } else if (dealType === 'SALE') {
      actions.push({ ...MARK_SOLD_ACTION })
      actions.push({ ...ARCHIVE_ACTION })
    } else {
      // Safe fallback for undefined / unrecognized equipment deal types:
      // backend only allows SOLD for SALE and RENTED for RENTAL,
      // while ARCHIVED is valid for all ACTIVE equipment listings.
      actions.push({ ...ARCHIVE_ACTION })
    }
  } else if (status === 'ARCHIVED') {
    actions.push({ ...RESTORE_ARCHIVED_ACTION })
  } else if (status === 'RENTED' && dealType === 'RENTAL') {
    actions.push({
      id: 'restore',
      label: 'إعادة إتاحة للإيجار',
      tone: 'primary',
      icon: 'refresh-outline',
      requiresConfirm: true,
      confirmTitle: GENERIC_CONFIRM_TITLE,
      confirmMessage: 'هل أنت متأكد من إعادة إتاحة هذه المعدة للإيجار؟',
      confirmLabel: GENERIC_CONFIRM_LABEL,
    })
  } else if (status === 'DRAFT') {
    actions.push({ ...SUBMIT_DRAFT_ACTION })
  }

  actions.push({ ...DELETE_ACTION })

  return actions
}

/** Parts deal types are SALE and WANTED, and SOLD is final. */
export function buildPartOwnerActions(
  status: ListingStatus,
  dealType?: DealType
): OwnerAction[] {
  const actions = editUnlessClosed(status)

  if (status === 'ACTIVE') {
    if (dealType === 'WANTED') {
      actions.push({ ...STOP_SEARCH_ACTION })
    } else if (dealType === 'SALE') {
      actions.push({ ...MARK_SOLD_ACTION })
      actions.push({ ...ARCHIVE_ACTION })
    } else {
      actions.push({ ...ARCHIVE_ACTION })
    }
  } else if (status === 'ARCHIVED') {
    actions.push({ ...RESTORE_ARCHIVED_ACTION })
  }

  actions.push({ ...DELETE_ACTION })

  return actions
}

/** Services have no deal type: the owner archives an active service and republishes an archived one. */
export function buildServiceOwnerActions(status: ListingStatus): OwnerAction[] {
  const actions = editUnlessClosed(status)

  if (status === 'ACTIVE') {
    actions.push({ ...ARCHIVE_ACTION })
  } else if (status === 'ARCHIVED') {
    actions.push({
      ...RESTORE_ARCHIVED_ACTION,
      label: 'إعادة نشر',
      confirmMessage: 'هل أنت متأكد من إعادة نشر هذه الخدمة؟',
    })
  }

  actions.push({ ...DELETE_ACTION })

  return actions
}

/** How long after asking the owner can take a deletion request back: the server refuses it later. */
const DELETION_CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000

const REQUEST_DELETION_ACTION: OwnerAction = {
  id: 'delete',
  label: 'طلب حذف',
  tone: 'danger',
  icon: 'trash-outline',
  requiresConfirm: true,
  confirmTitle: OPERATOR_DELETION_REQUEST_CONFIRM.title,
  confirmMessage: OPERATOR_DELETION_REQUEST_CONFIRM.message,
  confirmLabel: OPERATOR_DELETION_REQUEST_CONFIRM.confirmLabel,
}

const CANCEL_DELETION_ACTION: OwnerAction = {
  id: 'cancelDeletion',
  label: 'إلغاء طلب الحذف',
  tone: 'primary',
  icon: 'arrow-undo-outline',
  requiresConfirm: true,
  confirmTitle: 'إلغاء طلب الحذف',
  confirmMessage: 'هل تريد إلغاء طلب الحذف وإبقاء إعلان المشغل نشطاً في التطبيق؟',
  confirmLabel: 'إلغاء طلب الحذف',
  cancelLabel: 'تراجع',
}

function toggleAvailabilityAction(isAvailableForWork: boolean): OwnerAction {
  return {
    id: 'toggleAvailability',
    // Named after the status it moves to.
    label: operatorAvailabilityLabel(!isAvailableForWork),
    tone: 'neutral',
    icon: isAvailableForWork ? 'pause-circle-outline' : 'checkmark-circle-outline',
    requiresConfirm: false,
  }
}

export interface OperatorOwnerFacts {
  /** Undefined when the row does not say. */
  isAvailableForWork: boolean | undefined
  /** When the owner asked the admins to delete the listing, while they have not answered. */
  deletionRequestedAt: string | undefined
}

/**
 * An operator is not deleted by the owner: the owner asks the admins, and can take the request
 * back for a day. After that the listing only waits for them.
 */
export function buildOperatorOwnerActions({ isAvailableForWork, deletionRequestedAt }: OperatorOwnerFacts): OwnerAction[] {
  const actions: OwnerAction[] = [{ ...EDIT_ACTION }]
  if (isAvailableForWork !== undefined) actions.push(toggleAvailabilityAction(isAvailableForWork))
  if (deletionRequestedAt === undefined) {
    actions.push({ ...REQUEST_DELETION_ACTION })
  } else if (Date.now() - Date.parse(deletionRequestedAt) <= DELETION_CANCEL_WINDOW_MS) {
    actions.push({ ...CANCEL_DELETION_ACTION })
  }
  return actions
}
