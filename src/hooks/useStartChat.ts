import { useCallback, useContext } from 'react'
import { useRouter } from 'expo-router'
import { QueryClientContext } from '@tanstack/react-query'
import { useAuthStore } from '../store/authStore'
import type { ChatRoom } from '../types/listing.types'
import { chatApi } from '../api/chat'
import { toastService } from '../store/toastStore'
import { toExpoHref } from '../navigation/authRedirect'
import { useTermsGateStore } from '../store/termsGateStore'
import { isTermsNotAcceptedError } from '../utils/termsAndContentErrors'
import { contactErrorMessage } from '../utils/contactErrorMessage'
import type { ContactEntityType } from '../types/contact.types'

export interface UseStartChatReturn {
  /** Opens (or creates) the chat room for the entity. A failure is said here, so it never rejects. */
  startChat: () => Promise<void>
}

/**
 * useStartChat
 * The one place that starts a chat about a listing or profile entity:
 * - creates or reuses the room via chatApi.createRoom,
 * - puts the room in the ['chat-rooms'] cache and refreshes it,
 * - opens /chat/[id] with the other participant's name and avatar,
 * - opens the terms gate on a terms error, and says every other failure in a toast.
 *
 * It does not check sign-in; callers gate it (useListingContact uses useRequireAuth).
 */
export function useOpenChat() {
  const queryClient = useContext(QueryClientContext)
  const navRouter = useRouter()

  return useCallback(async (entityType: ContactEntityType, entityId: string, { replace = false } = {}): Promise<void> => {
    const open: typeof navRouter.push = (href) => (replace ? navRouter.replace(href) : navRouter.push(href))
    try {
      const res = await chatApi.createRoom({ entityType, entityId })
      const createdRoom = res.data
      if (!createdRoom?.id) {
        toastService.show({ kind: 'error', title: 'تعذر فتح المحادثة، أعد المحاولة' })
        return
      }
      if (queryClient) {
        queryClient.setQueryData<ChatRoom[]>(['chat-rooms'], (old) => {
          if (!Array.isArray(old)) return [createdRoom]
          const exists = old.some((r) => r.id === createdRoom.id)
          if (exists) {
            return old.map((r) => (r.id === createdRoom.id ? { ...r, ...createdRoom } : r))
          }
          return [createdRoom, ...old]
        })
        void queryClient.invalidateQueries({ queryKey: ['chat-rooms'] })
      }
      // Read the user when the chat starts, not when the screen rendered:
      // they may have signed in or switched account on this screen.
      const currentUserId = useAuthStore.getState().user?.id
      const otherP = createdRoom.participants?.find((p) => p.id !== currentUserId)
      const otherName = otherP?.displayName || otherP?.username
      const otherAvatar = otherP?.avatarUrl || otherP?.avatar
      if (otherName || otherAvatar) {
        open({
          pathname: '/chat/[id]',
          params: {
            id: createdRoom.id,
            ...(otherName ? { otherUserName: otherName } : {}),
            ...(otherAvatar ? { otherUserAvatar: otherAvatar } : {}),
          },
        })
      } else {
        open(toExpoHref(`/chat/${createdRoom.id}`))
      }
    } catch (err: unknown) {
      if (isTermsNotAcceptedError(err)) useTermsGateStore.getState().openFromActionError()
      else toastService.show({ kind: 'error', title: contactErrorMessage(err, 'تعذر فتح المحادثة') })
    }
  }, [navRouter, queryClient])
}

/** The same, for a button that always stands for one entity. */
export function useStartChat(entityType: ContactEntityType, entityId: string): UseStartChatReturn {
  const openChat = useOpenChat()
  const startChat = useCallback(() => openChat(entityType, entityId), [openChat, entityType, entityId])
  return { startChat }
}
