import { useCallback, useContext } from 'react'
import { useRouter } from 'expo-router'
import { QueryClientContext } from '@tanstack/react-query'
import { useAuthStore } from '../store/authStore'
import type { ChatRoom } from '../types/listing.types'
import { chatApi } from '../api/chat'
import { toastService } from '../store/toastStore'
import { toExpoHref } from '../components/auth/authRedirect'
import { isUserBlockedError } from '../utils/moderationErrors'
import { useTermsGateStore } from '../store/termsGateStore'
import { isTermsNotAcceptedError } from '../utils/termsAndContentErrors'
import { contactErrorMessage } from '../utils/contactErrorMessage'
import type { ContactEntityType } from './listing-detail/useListingContact'

export interface UseStartChatReturn {
  /** Opens (or creates) the chat room for the entity. Resolves to the error message, or null on success. */
  startChat: () => Promise<string | null>
}

/**
 * useStartChat
 * The one place that starts a chat about a listing or profile entity:
 * - creates or reuses the room via chatApi.createRoom,
 * - puts the room in the ['chat-rooms'] cache and refreshes it,
 * - opens /chat/[id] with the other participant's name and avatar,
 * - opens the terms gate on a terms error, toasts on a blocked-user error.
 *
 * It does not check sign-in; callers gate it (useListingContact uses useRequireAuth).
 */
export interface UseStartChatOptions {
  /**
   * Toast every error the user is not told about already (the terms gate opens on its own,
   * and a blocked user is always toasted). For callers with no error area, like a card.
   */
  toastErrors?: boolean
}

export function useStartChat(
  entityType: ContactEntityType,
  entityId: string,
  options: UseStartChatOptions = {}
): UseStartChatReturn {
  const { toastErrors = false } = options
  const queryClient = useContext(QueryClientContext)
  const navRouter = useRouter()

  const startChat = useCallback(async (): Promise<string | null> => {
    try {
      const res = await chatApi.createRoom({ entityType, entityId })
      const createdRoom = res.data
      if (!createdRoom?.id) return null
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
        navRouter.push({
          pathname: '/chat/[id]',
          params: {
            id: createdRoom.id,
            ...(otherName ? { otherUserName: otherName } : {}),
            ...(otherAvatar ? { otherUserAvatar: otherAvatar } : {}),
          },
        })
      } else {
        navRouter.push(toExpoHref(`/chat/${createdRoom.id}`))
      }
      return null
    } catch (err: unknown) {
      const message = contactErrorMessage(err, 'تعذر فتح المحادثة')
      if (isTermsNotAcceptedError(err)) {
        useTermsGateStore.getState().openFromActionError()
      } else if (isUserBlockedError(err) || toastErrors) {
        toastService.show({ kind: 'error', title: message })
      }
      return message
    }
  }, [entityType, entityId, navRouter, queryClient, toastErrors])

  return { startChat }
}
