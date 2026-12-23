import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useListingNavigation } from '../navigation/useListingNavigation'
import { useAuthStore } from '../store/authStore'
import { toastService } from '../store/toastStore'
import type { MyListingItem } from '../types/my-listings.types'
import type { OwnerAction } from '../types/ownerActions.types'
import { assertOwnerHasPhoneForEdit } from '../utils/assertOwnerHasPhoneForEdit'
import { translateOperatorOwnerError } from '../utils/listing-detail/operatorOwnerErrors'
import { resolveOwnerActionSuccessToastTitle } from '../utils/listing-detail/ownerActionToast'
import { confirmOwnerAction } from '../utils/listing-status/confirmOwnerAction'
import { operatorActionDoneTitle, sendOperatorOwnerCommand } from '../utils/listing-status/operatorOwnerCommands'
import { ownerCardState } from '../utils/listing-status/ownerCardState'
import {
  deleteOwnedListing,
  isOwnerStatusSection,
  sendOwnerStatusCommand,
  type OwnerStatusSection,
} from '../utils/listing-status/ownerStatusCommands'
import { OWNER_STATUS_FALLBACK_MESSAGE, showOwnerStatusError } from '../utils/listing-status/ownerStatusErrors'
import { promptProfilePhoneRequired } from '../utils/profilePhoneGuard'
import { removeCachedRow } from '../utils/removeCachedRow'
import { showErrorDialog } from '../utils/showErrorDialog'
import { useBusyListings } from './useBusyListings'

/** Where each section keeps the owner's own listings. */
const MY_LIST_KEY: Record<OwnerStatusSection, string> = {
  car: 'my-cars',
  bus: 'my-buses',
  equipment: 'my-equipment',
  part: 'my-parts',
  service: 'my-services',
}

/** What the owner does from a card in my listings: edit, and what "⋯" offers. `refresh` reloads the lists. */
export function useMyListingOwnerActions(refresh: () => Promise<void>) {
  const queryClient = useQueryClient()
  const { editListing } = useListingNavigation()
  const { isBusy, runBusy } = useBusyListings()

  const deleteListing = useCallback(
    (item: MyListingItem, section: OwnerStatusSection) =>
      runBusy(item, async () => {
        const queryKey = [MY_LIST_KEY[section]]
        const before = queryClient.getQueriesData({ queryKey })
        queryClient.setQueriesData({ queryKey }, (cached: unknown) => removeCachedRow(cached, item.id))
        try {
          await deleteOwnedListing(queryClient, section, item.id)
          toastService.show({ kind: 'success', title: resolveOwnerActionSuccessToastTitle('delete') })
        } catch (err: unknown) {
          for (const [key, cached] of before) queryClient.setQueryData(key, cached)
          showErrorDialog(err, 'حدث خطأ أثناء الحذف')
        }
      }),
    [queryClient, runBusy],
  )

  const changeStatus = useCallback(
    (item: MyListingItem, section: OwnerStatusSection, version: number, action: OwnerAction) =>
      runBusy(item, async () => {
        try {
          await sendOwnerStatusCommand(queryClient, { section, id: item.id, version, actionId: action.id })
          await refresh()
          toastService.show({ kind: 'success', title: resolveOwnerActionSuccessToastTitle(action.id) })
        } catch (err: unknown) {
          showOwnerStatusError(err, {
            onAddImages: () => void editListing(section, item.id, undefined, 'images'),
            onStaleVersion: () => void refresh(),
          })
        }
      }),
    [queryClient, runBusy, refresh, editListing],
  )

  const runOnOperator = useCallback(
    (item: MyListingItem, action: OwnerAction) =>
      runBusy(item, async () => {
        try {
          await sendOperatorOwnerCommand(queryClient, {
            id: item.id,
            actionId: action.id,
            isAvailableForWork: item.mapped?.isAvailableForWork,
            deletionRequestId: item.pendingDeletionRequest?.id,
          })
          const title = operatorActionDoneTitle(action.id)
          if (title) toastService.show({ kind: 'success', title })
        } catch (err: unknown) {
          toastService.show({ kind: 'error', title: translateOperatorOwnerError(err) })
        }
      }),
    [queryClient, runBusy],
  )

  const choose = useCallback(
    (item: MyListingItem, action: OwnerAction) => {
      const { entityType: section, version } = item
      if (!isOwnerStatusSection(section)) {
        confirmOwnerAction(action, () => runOnOperator(item, action))
        return
      }
      if (action.id === 'delete') {
        confirmOwnerAction(action, () => deleteListing(item, section))
        return
      }
      if ((action.id === 'restore' || action.id === 'submit') && !useAuthStore.getState().user?.phone) {
        promptProfilePhoneRequired()
        return
      }
      // A row without its version is reloaded, never sent with a guessed one the server would refuse.
      if (version === undefined) {
        toastService.show({ kind: 'error', title: OWNER_STATUS_FALLBACK_MESSAGE })
        void refresh()
        return
      }
      confirmOwnerAction(action, () => changeStatus(item, section, version, action))
    },
    [runOnOperator, deleteListing, changeStatus, refresh],
  )

  const openMenu = useCallback(
    (item: MyListingItem) => {
      const { status, menu } = ownerCardState(item, Boolean(useAuthStore.getState().user?.deletionScheduledAt))
      toastService.showActionSheet({
        title: item.mapped?.title || item.title,
        subtitle: `الحالة: ${status.label}`,
        options: menu.map((action) => ({
          text: action.label,
          icon: action.icon,
          style: action.tone === 'danger' ? 'destructive' : 'default',
          onPress: () => choose(item, action),
        })),
      })
    },
    [choose],
  )

  const edit = useCallback(
    (item: MyListingItem) => {
      // As on the operator's own page.
      if (item.entityType === 'operator' && !assertOwnerHasPhoneForEdit()) return
      void editListing(item.entityType, item.id)
    },
    [editListing],
  )

  return { edit, openMenu, isBusy }
}
