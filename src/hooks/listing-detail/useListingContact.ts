import { useState, useCallback } from 'react'
import { Linking } from 'react-native'
import { contactApi, ContactInfo } from '../../api/contact'
import { toastService } from '../../store/toastStore'
import { useRequireAuth } from './useRequireAuth'
import { isUserBlockedError } from '../../utils/moderationErrors'
import { contactErrorMessage } from '../../utils/contactErrorMessage'
import { useStartChat } from '../useStartChat'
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

export interface UseListingContactOptions {
  /**
   * Show every failure as a toast (own listing, removed listing, network, chat errors).
   * A card has no place to draw `error`, so without this a failed tap looks like a dead button.
   * Detail screens draw `error` themselves and leave this off.
   */
  toastErrors?: boolean
}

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
 * - chat(): creates/opens a chat room via useStartChat.
 * - Surfaces backend Arabic error messages in reactive error state.
 * - Strictly zero PII logging (never logs phone or WhatsApp numbers).
 */
export function useListingContact(
  entityType: ContactEntityType,
  id: string,
  redirectPath: string,
  listingTitle?: string,
  options: UseListingContactOptions = {}
): UseListingContactReturn {
  const { toastErrors = false } = options
  const [busyAction, setBusyAction] = useState<ContactActionType | null>(null)
  const busy = busyAction !== null
  const [error, setError] = useState<string | null>(null)
  const [contactInfo, setContactInfo] = useState<ContactInfo | null>(null)

  const { requireAuth } = useRequireAuth()
  const { startChat } = useStartChat(entityType, id, { toastErrors })

  const startChatInternal = useCallback(async () => {
    const message = await startChat()
    if (message) setError(message)
  }, [startChat])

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
    } catch (err: unknown) {
      setError(contactErrorMessage(err, 'تعذر جلب بيانات الاتصال'))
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
        } catch (err: unknown) {
          const message = contactErrorMessage(err, 'تعذر جلب بيانات الاتصال')
          setError(message)
          if (toastErrors || isUserBlockedError(err)) {
            toastService.show({ kind: 'error', title: message })
          }
        } finally {
          setBusyAction(null)
        }
      })()
    })
  }, [busyAction, contactInfo, entityType, id, redirectPath, requireAuth, startChatInternal, toastErrors])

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
        } catch (err: unknown) {
          const message = contactErrorMessage(err, 'تعذر جلب بيانات التواصل')
          setError(message)
          if (toastErrors || isUserBlockedError(err)) {
            toastService.show({ kind: 'error', title: message })
          }
        } finally {
          setBusyAction(null)
        }
      })()
    })
  }, [busyAction, contactInfo, entityType, id, redirectPath, listingTitle, requireAuth, startChatInternal, toastErrors])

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
