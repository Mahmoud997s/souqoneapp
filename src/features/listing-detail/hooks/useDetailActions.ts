import { useCallback, useState } from 'react'
import { useRouter } from 'expo-router'
import { useFavoriteToggle } from '../../../hooks/listing-detail/useFavoriteToggle'
import { useListingContact } from '../../../hooks/listing-detail/useListingContact'
import { toastService } from '../../../store/toastStore'
import { useShareListing } from '../../../hooks/listing-detail/useShareListing'
import type { OwnerAction, OwnerActionId, OwnerBusyAction } from '../../../types/ownerActions.types'
import { OWNER_STATUS_TARGET } from '../../../utils/listing-detail/ownerActionMatrix'
import { confirmAndRunOwnerAction } from '../../../utils/listing-status/confirmAndRunOwnerAction'
import type { DetailPageModel } from '../model/detailPage.types'

/** What a section lets the owner of its ad do. */
export interface OwnerControls {
  actions: readonly OwnerAction[]
  busyAction: OwnerBusyAction
  run: (id: OwnerActionId) => Promise<void>
  /** Given by a section that asks and reports in its own words, in place of the listing flow. */
  perform?: (action: OwnerAction) => void
  /** Opens the edit flow, on the photos step when asked. */
  edit: (step?: 'images') => void
}

interface DetailActionsInput {
  page: DetailPageModel
  owner: OwnerControls
  refetch: () => Promise<unknown>
}

/** Back to where the reader came from, or home when the page was opened from a link. */
export function useGoBack(): () => void {
  const router = useRouter()
  return useCallback(() => {
    if (router.canGoBack()) router.back()
    else router.push('/')
  }, [router])
}

/** Everything the page's buttons do. */
export function useDetailActions({ page, owner, refetch }: DetailActionsInput) {
  const favorite = useFavoriteToggle(page.entityType, page.id, false, { redirectPath: page.route })
  const { share } = useShareListing(page, { shareTitle: page.title, entityType: page.entityType })
  const contact = useListingContact(page.entityType, page.id, page.route, page.title, { toastErrors: true })

  const goBack = useGoBack()

  const runOwnerAction = (actionId: OwnerActionId) => {
    if (actionId === 'edit') {
      owner.edit()
      return
    }
    const action = owner.actions.find((item) => item.id === actionId)
    if (!action) return
    if (owner.perform) {
      owner.perform(action)
      return
    }
    confirmAndRunOwnerAction({
      action,
      run: () => owner.run(actionId),
      onDeleted: goBack,
      onStatusChanged: refetch,
      onAddImages: () => owner.edit('images'),
    })
  }

  // The changes of a listing's status stand behind one button, and a deletion request is taken back
  // on its own card. Every other action stands in the bar.
  const statuses = owner.actions.filter(({ id }) => OWNER_STATUS_TARGET[id] !== undefined)
  const barActions = owner.actions.filter((action) => !statuses.includes(action) && action.id !== 'cancelDeletion')
  const chooseStatus = () =>
    toastService.showActionSheet({
      title: 'إدارة حالة الإعلان',
      options: statuses.map((action) => ({ text: action.label, icon: action.icon, onPress: () => runOwnerAction(action.id) })),
    })
  const manageStatus = statuses.length > 0 && !page.isHidden ? chooseStatus : null

  const canCancelDeletion = !owner.busyAction && owner.actions.some(({ id }) => id === 'cancelDeletion')
  const cancelDeletion = canCancelDeletion ? () => runOwnerAction('cancelDeletion') : null

  return { favorite, share, contact, goBack, runOwnerAction, barActions, manageStatus, cancelDeletion }
}

/** The photo viewer over the page. */
export function usePhotoViewer() {
  const [openAt, setOpenAt] = useState<number | null>(null)
  const close = useCallback(() => setOpenAt(null), [])
  return { openAt, open: setOpenAt, close }
}
