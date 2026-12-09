import { useState, useCallback, useContext } from 'react'
import { Linking } from 'react-native'
import { router, useRouter } from 'expo-router'
import { QueryClientContext } from '@tanstack/react-query'
import { useAuthStore } from '../../store/authStore'
import type { ChatRoom } from '../../types/listing.types'
import { contactApi, ContactInfo } from '../../api/contact'
import { chatApi } from '../../api/chat'
import { toastService } from '../../store/toastStore'
import { useRequireAuth } from './useRequireAuth'
import { toExpoHref } from '../../components/auth/authRedirect'
import { getDetailErrorKind } from '../../utils/listing-detail/getDetailErrorKind'
import { isUserBlockedError, USER_BLOCKED_MESSAGE_AR } from '../../utils/moderationErrors'
import { useTermsGateStore } from '../../store/termsGateStore'
import {
  TERMS_NOT_ACCEPTED_MESSAGE_AR,
  isTermsNotAcceptedError,
} from '../../utils/termsAndContentErrors'
import type { ContactActionType } from '../../components/listing-detail/ContactActions'

export type ContactEntityType =
  | 'LISTING'
  | 'BUS_LISTING'
  | 'EQUIPMENT_LISTING'
  | 'OPERATOR_LISTING'
  | 'SPARE_PART'
  | 'CAR_SERVICE'
  | 'DRIVER_JOB'
  | 'JOB'
  | 'DRIVER_PROFILE'
  | 'EMPLOYER_PROFILE'
  | 'CARRIER_PROFILE'
  | 'TRANSPORT_REQUEST'
  | (string & {})

export interface UseListingContactReturn {
  busy: boolean
  busyAction: ContactActionType | null
  error: string | null
  phone: string | null
  whatsappNumber: string | null
  contactInfo: ContactInfo | null
  call: () => Promise<void>
  whatsApp: () => Promise<void>
  chat: () => Promise<void>
  getContact: () => Promise<ContactInfo | null>
}

function extractErrorMessage(err: any, fallback: string): string {
  if (isTermsNotAcceptedError(err)) {
    return TERMS_NOT_ACCEPTED_MESSAGE_AR
  }
  if (isUserBlockedError(err)) {
    return USER_BLOCKED_MESSAGE_AR
  }
  const kind = getDetailErrorKind(err)
  if (kind === 'offline') {
    return 'تعذر الاتصال بالإنترنت. يرجى التحقق من اتصالك والمحاولة مجدداً'
  }
  if (kind === 'timeout') {
    return 'انتهت مهلة الاتصال بالخادم. يرجى إعادة المحاولة'
  }
  const msg = err?.response?.data?.message ?? err?.message ?? fallback
  if (Array.isArray(msg)) {
    return msg.join('\n')
  }
  if (typeof msg === 'string') {
    return msg
  }
  return fallback
}

/**
 * useListingContact
 * Secure contact interaction hook for listings across all verticals.
 * Supports all 12 backend entity types:
 * - LISTING, BUS_LISTING, EQUIPMENT_LISTING, OPERATOR_LISTING
 * - SPARE_PART, CAR_SERVICE, DRIVER_JOB, JOB
 * - DRIVER_PROFILE, EMPLOYER_PROFILE, CARRIER_PROFILE, TRANSPORT_REQUEST
 *
 * Gated on authentication via useRequireAuth.
 * - call(): opens tel: URL, or falls back to chat if phone is null.
 * - whatsApp(): opens whatsapp://send URL, or falls back to chat if whatsappNumber is null.
 * - chat(): creates/opens a chat room via chatApi.createRoom.
 * - Surfaces backend Arabic error messages in reactive error state.
 * - Strictly zero PII logging (never logs phone or WhatsApp numbers).
 */
export function useListingContact(
  entityType: ContactEntityType,
  id: string,
  redirectPath: string,
  listingTitle?: string
): UseListingContactReturn {
  const [busyAction, setBusyAction] = useState<ContactActionType | null>(null)
  const busy = busyAction !== null
  const [error, setError] = useState<string | null>(null)
  const [contactInfo, setContactInfo] = useState<ContactInfo | null>(null)

  const { requireAuth } = useRequireAuth()
  const queryClient = useContext(QueryClientContext)
  const currentUserId = useAuthStore((s) => s.user?.id)

  let navRouter: any = router
  try {
    if (typeof useRouter === 'function') {
      const r = useRouter()
      if (r && typeof r.push === 'function') {
        navRouter = r
      }
    }
  } catch {}

  const startChatInternal = useCallback(async () => {
    try {
      const res = await chatApi.createRoom({
        entityType,
        entityId: id,
      })
      if (res.data?.id) {
        const createdRoom = res.data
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
      }
    } catch (err: any) {
      const message = extractErrorMessage(err, 'تعذر فتح المحادثة')
      setError(message)
      if (isTermsNotAcceptedError(err)) {
        useTermsGateStore.getState().openFromActionError()
      } else if (isUserBlockedError(err)) {
        toastService.show({ kind: 'error', title: message })
      }
    }
  }, [entityType, id, navRouter])

  const chat = useCallback(async () => {
    if (busyAction !== null) return
    requireAuth(redirectPath, () => {
      setBusyAction('chat')
      setError(null)
      ;(async () => {
        try {
          await startChatInternal()
        } finally {
          setBusyAction(null)
        }
      })()
    })
  }, [busyAction, redirectPath, requireAuth, startChatInternal])

  const getContact = useCallback(async (): Promise<ContactInfo | null> => {
    try {
      const res = await contactApi.getContact(entityType, id)
      if (res.data) {
        setContactInfo(res.data)
        return res.data
      }
      return null
    } catch (err: any) {
      setError(extractErrorMessage(err, 'تعذر جلب بيانات الاتصال'))
      return null
    }
  }, [entityType, id])

  const call = useCallback(async () => {
    if (busyAction !== null) return
    requireAuth(redirectPath, () => {
      setBusyAction('call')
      setError(null)
      ;(async () => {
        try {
          let info = contactInfo
          if (!info) {
            const res = await contactApi.getContact(entityType, id)
            info = res.data ?? null
            setContactInfo(info)
          }
          const phone = info?.phone
          if (phone) {
            const cleanPhone = phone.replace(/[^0-9+]/g, '')
            try {
              await Linking.openURL(`tel:${cleanPhone}`)
            } catch {
              setError('تعذر فتح تطبيق الهاتف')
              toastService.show({ kind: 'error', title: 'تعذر إجراء المكالمة' })
            }
          } else {
            // Fall back to chat when phone is absent
            await startChatInternal()
          }
        } catch (err: any) {
          const message = extractErrorMessage(err, 'تعذر جلب بيانات الاتصال')
          setError(message)
          if (isUserBlockedError(err)) {
            toastService.show({ kind: 'error', title: message })
          }
        } finally {
          setBusyAction(null)
        }
      })()
    })
  }, [busyAction, contactInfo, entityType, id, redirectPath, requireAuth, startChatInternal])

  const whatsApp = useCallback(async () => {
    if (busyAction !== null) return
    requireAuth(redirectPath, () => {
      setBusyAction('whatsapp')
      setError(null)
      ;(async () => {
        try {
          let info = contactInfo
          if (!info) {
            const res = await contactApi.getContact(entityType, id)
            info = res.data ?? null
            setContactInfo(info)
          }
          const whatsappNumber = info?.whatsappNumber
          if (whatsappNumber) {
            const cleanPhone = whatsappNumber.replace(/[^0-9+]/g, '')
            const messageText = listingTitle
              ? `مرحباً، بخصوص إعلانك: ${listingTitle}`
              : 'مرحباً، بخصوص إعلانك'
            const encodedMsg = encodeURIComponent(messageText)
            try {
              await Linking.openURL(`whatsapp://send?phone=${cleanPhone}&text=${encodedMsg}`)
            } catch {
              setError('تعذر فتح تطبيق واتساب')
              toastService.show({ kind: 'error', title: 'تعذر فتح واتساب' })
            }
          } else {
            // Fall back to chat when WhatsApp is disabled / absent
            await startChatInternal()
          }
        } catch (err: any) {
          const message = extractErrorMessage(err, 'تعذر جلب بيانات التواصل')
          setError(message)
          if (isUserBlockedError(err)) {
            toastService.show({ kind: 'error', title: message })
          }
        } finally {
          setBusyAction(null)
        }
      })()
    })
  }, [busyAction, contactInfo, entityType, id, redirectPath, listingTitle, requireAuth, startChatInternal])

  return {
    busy,
    busyAction,
    error,
    phone: contactInfo?.phone ?? null,
    whatsappNumber: contactInfo?.whatsappNumber ?? null,
    contactInfo,
    call,
    whatsApp,
    chat,
    getContact,
  }
}
