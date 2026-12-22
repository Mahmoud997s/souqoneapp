import { useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type {
  OwnerAction,
  OwnerActionId,
  OwnerBusyAction,
} from '../../components/listing-detail/OwnerManageBar'
import type { ListingStatus } from '../../utils/listing-detail/ownerActionMatrix'
import { useAuthStore } from '../../store/authStore'
import { promptProfilePhoneRequired } from '../../utils/profilePhoneGuard'
import {
  buildSectionOwnerActions,
  deleteOwnedListing,
  ownerListingDetailQueryPrefix,
  sendOwnerStatusCommand,
  type DetailOwnerSection,
} from '../../utils/listing-status/ownerStatusCommands'
import { isOptimisticLockError } from './useUpdateCarListing'

/** The facts of a listing that decide its owner actions and the version its status change sends. */
export interface OwnerStatusListing {
  id: string
  version: number
  status: ListingStatus
  dealType?: string
}

export interface UseListingOwnerStatusActionsResult {
  actions: OwnerAction[]
  run: (id: OwnerActionId) => Promise<void>
  busy: boolean
  busyAction: OwnerBusyAction
}

/**
 * The owner actions of a bus, equipment, part or service detail screen, from the shared matrix
 * that mirrors the server's status rules. `run` sends the status change or the delete and
 * refreshes the section's caches; `edit` stays with the screen. Activating needs a profile
 * phone, as the server's contact gate does. A stale version reloads the detail, then rethrows
 * so the screen shows the shared status error.
 */
export function useListingOwnerStatusActions(
  section: DetailOwnerSection,
  listing: OwnerStatusListing | null | undefined
): UseListingOwnerStatusActionsResult {
  const queryClient = useQueryClient()
  const [busyAction, setBusyAction] = useState<OwnerBusyAction>(null)
  const pendingRef = useRef<OwnerBusyAction>(null)

  const status = listing?.status
  const dealType = listing?.dealType
  const actions = useMemo<OwnerAction[]>(
    () => (status ? buildSectionOwnerActions(section, status, dealType) : []),
    [section, status, dealType]
  )

  const runExclusive = async (id: OwnerActionId, work: () => Promise<void>): Promise<void> => {
    pendingRef.current = id
    setBusyAction(id)
    try {
      await work()
    } finally {
      pendingRef.current = null
      setBusyAction(null)
    }
  }

  const run = async (id: OwnerActionId): Promise<void> => {
    if (!listing || id === 'edit' || pendingRef.current !== null) return

    if (id === 'restore' || id === 'submit') {
      if (!useAuthStore.getState().user?.phone) {
        promptProfilePhoneRequired()
        return
      }
    }

    if (id === 'delete') {
      await runExclusive(id, () => deleteOwnedListing(queryClient, section, listing.id))
      return
    }

    await runExclusive(id, async () => {
      try {
        await sendOwnerStatusCommand(queryClient, {
          section,
          id: listing.id,
          version: listing.version,
          actionId: id,
        })
      } catch (err: unknown) {
        if (isOptimisticLockError(err)) {
          await queryClient.refetchQueries({ queryKey: ownerListingDetailQueryPrefix(section, listing.id) })
        }
        throw err
      }
    })
  }

  return { actions, run, busy: busyAction !== null, busyAction }
}
