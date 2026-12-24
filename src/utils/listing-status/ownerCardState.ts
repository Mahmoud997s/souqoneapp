import { LISTING_STATUS_LABELS } from '../../constants/listingStatus'
import { operatorAvailabilityLabel } from '../../constants/operators'
import type { MyListingItem } from '../../types/my-listings.types'
import type { OwnerAction } from '../../types/ownerActions.types'
import { parseListingStatus, type ListingStatus } from '../listing-detail/listingStatus'
import { buildOperatorOwnerActions } from '../listing-detail/ownerActionMatrix'
import { buildSectionOwnerActions, isOwnerStatusSection } from './ownerStatusCommands'

export interface OwnerCardStatus {
  label: string
  /** 'live' while others can see it, 'warning' when somebody or something else stopped it. */
  tone: 'live' | 'warning' | 'neutral'
}

/** Everything the owner's card in my listings shows and offers beyond the listing itself. */
export interface OwnerCardState {
  status: OwnerCardStatus
  /** The photo is drawn faded: others do not see the listing, or it is over. */
  isFaded: boolean
  /** The admins' words, when they hid the listing and said why. */
  hiddenReason: string | null
  canEdit: boolean
  /** What "⋯" offers, the delete last. */
  menu: OwnerAction[]
}

type StatusLook = Pick<OwnerCardState, 'status' | 'isFaded'>

const HIDDEN_BY_ADMINS: StatusLook = { status: { label: 'مخفي من الإدارة', tone: 'warning' }, isFaded: true }
const HIDDEN_FOR_NOW: StatusLook = { status: { label: 'مخفي مؤقتًا', tone: 'warning' }, isFaded: true }

const LISTING_LOOKS: Record<ListingStatus, StatusLook> = {
  ACTIVE: { status: { label: LISTING_STATUS_LABELS.ACTIVE, tone: 'live' }, isFaded: false },
  DRAFT: { status: { label: LISTING_STATUS_LABELS.DRAFT, tone: 'neutral' }, isFaded: false },
  SOLD: { status: { label: LISTING_STATUS_LABELS.SOLD, tone: 'neutral' }, isFaded: true },
  RENTED: { status: { label: LISTING_STATUS_LABELS.RENTED, tone: 'neutral' }, isFaded: true },
  ARCHIVED: { status: { label: LISTING_STATUS_LABELS.ARCHIVED, tone: 'neutral' }, isFaded: true },
  SUSPENDED: { status: { label: LISTING_STATUS_LABELS.SUSPENDED, tone: 'warning' }, isFaded: true },
}

/** An operator's card has no photo to fade, and says whether they take work, not whether it is published. */
function operatorLook({ mapped, pendingDeletionRequest }: MyListingItem): StatusLook {
  if (pendingDeletionRequest) return { status: { label: 'طلب حذف قيد المراجعة', tone: 'warning' }, isFaded: false }
  const isAvailable = mapped?.isAvailableForWork !== false
  return {
    status: { label: operatorAvailabilityLabel(isAvailable), tone: isAvailable ? 'live' : 'neutral' },
    isFaded: false,
  }
}

function lookOf(item: MyListingItem, isAccountLeaving: boolean): StatusLook {
  if (item.hiddenByModeration) return HIDDEN_BY_ADMINS
  if (item.entityType === 'operator') return operatorLook(item)
  const status = parseListingStatus(item.rawStatus)
  // The others are already out of sight, and their own status says more.
  if (isAccountLeaving && (status === 'ACTIVE' || status === 'RENTED')) return HIDDEN_FOR_NOW
  return LISTING_LOOKS[status]
}

function actionsOf({ entityType, rawStatus, mapped, pendingDeletionRequest }: MyListingItem): OwnerAction[] {
  if (isOwnerStatusSection(entityType)) {
    return buildSectionOwnerActions(entityType, parseListingStatus(rawStatus), mapped?.dealType)
  }
  return buildOperatorOwnerActions({
    isAvailableForWork: mapped?.isAvailableForWork,
    deletionRequestedAt: pendingDeletionRequest?.createdAt,
  })
}

/** Where an ad stands, in the words its owner reads on their card and on its page. */
export function ownerStatusOf(status: ListingStatus, isHiddenByAdmins: boolean): OwnerCardStatus {
  return (isHiddenByAdmins ? HIDDEN_BY_ADMINS : LISTING_LOOKS[status]).status
}

/** `isAccountLeaving`: the owner's account is scheduled for deletion, so the server hides what it sells. */
export function ownerCardState(item: MyListingItem, isAccountLeaving: boolean): OwnerCardState {
  const actions = actionsOf(item)
  return {
    ...lookOf(item, isAccountLeaving),
    hiddenReason: (item.hiddenByModeration && item.moderationReason) || null,
    canEdit: actions.some((action) => action.id === 'edit'),
    menu: actions.filter((action) => action.id !== 'edit'),
  }
}
