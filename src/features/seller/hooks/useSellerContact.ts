import { useCallback, useEffect, useRef } from 'react'
import { Linking } from 'react-native'
import { router } from 'expo-router'
import { useOpenChat } from '../../../hooks/useStartChat'
import { loginRoute } from '../../../navigation/listingRoutes'
import { toastService } from '../../../store/toastStore'
import { useAuthStore } from '../../../store/authStore'
import { contactErrorMessage } from '../../../utils/contactErrorMessage'
import { findNewestPublicProfileChatTarget } from '../../../utils/publicProfileChatTarget'

interface SellerContactOptions {
  userId: string
  operatorListingId?: string | null
  /** The seller's page is read and it is not the viewer's own. */
  canChat: boolean
  /** The page was opened to start the chat, after signing in for it. */
  autoChat: boolean
}

function openOutside(url: string, failure: string) {
  Linking.openURL(url).catch(() => toastService.show({ kind: 'error', title: failure }))
}

/** The three ways to reach a seller: a chat about their newest ad, a call and WhatsApp. */
export function useSellerContact({ userId, operatorListingId, canChat, autoChat }: SellerContactOptions) {
  const isSignedIn = useAuthStore((state) => Boolean(state.user))
  const openChat = useOpenChat()
  const hasStarted = useRef(false)

  const chatAboutNewest = useCallback(
    async (replace: boolean) => {
      try {
        const target = await findNewestPublicProfileChatTarget(userId, operatorListingId)
        if (!target) {
          toastService.show({ kind: 'error', title: 'لم نعثر على إعلان نشط، أعد المحاولة' })
          return
        }
        await openChat(target.entityType, target.entityId, { replace })
      } catch (err: unknown) {
        toastService.show({ kind: 'error', title: contactErrorMessage(err, 'تعذر فتح المحادثة') })
      }
    },
    [openChat, operatorListingId, userId],
  )

  useEffect(() => {
    if (!autoChat || !isSignedIn || !canChat || hasStarted.current) return
    hasStarted.current = true
    void chatAboutNewest(true)
  }, [autoChat, canChat, chatAboutNewest, isSignedIn])

  const chat = useCallback(() => {
    if (isSignedIn) void chatAboutNewest(false)
    else router.push(loginRoute(`/profile/${userId}?autoChat=1`))
  }, [chatAboutNewest, isSignedIn, userId])

  const call = useCallback((phone: string) => {
    const digits = phone.replace(/[^\d+]/g, '')
    if (digits) openOutside(`tel:${digits}`, 'تعذر إجراء المكالمة')
  }, [])

  const whatsApp = useCallback((phone: string) => {
    const digits = phone.replace(/\D/g, '')
    if (digits) openOutside(`https://wa.me/${digits}`, 'تعذر فتح واتساب')
  }, [])

  return { chat, call, whatsApp }
}
