import { useState, useCallback } from 'react'
import { Linking } from 'react-native'
import { contactApi, ContactInfo } from '../../api/contact'
import { toastService } from '../../store/toastStore'
import { useRequireAuth } from './useRequireAuth'
import { isUserBlockedError } from '../../utils/moderationErrors'
import { contactErrorMessage } from '../../utils/contactErrorMessage'
import { useStartChat } from '../useStartChat'
import type { ContactActionType, ContactEntityType } from '../../types/contact.types'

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
  /** The seller's number once it was read: undefined before that, null when the ad carries none. */
  phone: string | null | undefined
  /** Reads the number to show it, without calling it. */
  reveal: () => Promise<void>
  call: () => Promise<void>
  whatsApp: () => Promise<void>
  chat: () => Promise<void>
}

interface ContactState {
  /** The listing this state is about. A list reuses the card for another listing, so state of an older one counts as none. */
  listing: string
  busyAction: ContactActionType | null
  error: string | null
  contactInfo: ContactInfo | null
}

interface OutsideApp {
  urlFor: (info: ContactInfo | null) => string | null
  readFailed: string
  openFailed: string
  openFailedToast: string
}

const digitsOf = (phone: string) => phone.replace(/[^0-9+]/g, '')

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
  const listing = `${entityType}:${id}`
  const [saved, setSaved] = useState<ContactState | null>(null)
  const { busyAction, error, contactInfo } =
    saved?.listing === listing ? saved : { busyAction: null, error: null, contactInfo: null }

  const { requireAuth } = useRequireAuth()
  const { startChat } = useStartChat(entityType, id, { toastErrors })

  /** Drops an answer that comes back after the card moved on to another listing. */
  const update = useCallback(
    (change: Partial<Omit<ContactState, 'listing'>>) =>
      setSaved((current) => (current?.listing === listing ? { ...current, ...change } : current)),
    [listing]
  )

  const run = useCallback(
    (action: ContactActionType, work: () => Promise<void>) => {
      if (busyAction !== null) return
      requireAuth(redirectPath, () => {
        setSaved({ listing, busyAction: action, error: null, contactInfo })
        void work().finally(() => update({ busyAction: null }))
      })
    },
    [busyAction, contactInfo, listing, redirectPath, requireAuth, update]
  )

  const openChat = useCallback(async () => {
    const message = await startChat()
    if (message) update({ error: message })
  }, [startChat, update])

  const readContact = useCallback(async (): Promise<ContactInfo | null> => {
    if (contactInfo) return contactInfo
    const res = await contactApi.getContact(entityType, id)
    const info = res.data ?? null
    update({ contactInfo: info })
    return info
  }, [contactInfo, entityType, id, update])

  const openOutsideApp = useCallback(
    async ({ urlFor, readFailed, openFailed, openFailedToast }: OutsideApp) => {
      let url: string | null
      try {
        url = urlFor(await readContact())
      } catch (err: unknown) {
        const message = contactErrorMessage(err, readFailed)
        update({ error: message })
        if (toastErrors || isUserBlockedError(err)) toastService.show({ kind: 'error', title: message })
        return
      }
      if (!url) {
        await openChat()
        return
      }
      try {
        await Linking.openURL(url)
      } catch {
        update({ error: openFailed })
        toastService.show({ kind: 'error', title: openFailedToast })
      }
    },
    [openChat, readContact, toastErrors, update]
  )

  const chat = useCallback(async () => run('chat', openChat), [run, openChat])

  const reveal = useCallback(
    async () =>
      run('reveal', async () => {
        try {
          await readContact()
        } catch (err: unknown) {
          const message = contactErrorMessage(err, 'تعذر جلب بيانات الاتصال')
          update({ error: message })
          toastService.show({ kind: 'error', title: message })
        }
      }),
    [run, readContact, update]
  )

  const call = useCallback(
    async () =>
      run('call', () =>
        openOutsideApp({
          urlFor: (info) => (info?.phone ? `tel:${digitsOf(info.phone)}` : null),
          readFailed: 'تعذر جلب بيانات الاتصال',
          openFailed: 'تعذر فتح تطبيق الهاتف',
          openFailedToast: 'تعذر إجراء المكالمة',
        })
      ),
    [run, openOutsideApp]
  )

  const whatsApp = useCallback(async () => {
    const text = encodeURIComponent(listingTitle ? `مرحباً، بخصوص إعلانك: ${listingTitle}` : 'مرحباً، بخصوص إعلانك')
    run('whatsapp', () =>
      openOutsideApp({
        urlFor: (info) => (info?.whatsappNumber ? `whatsapp://send?phone=${digitsOf(info.whatsappNumber)}&text=${text}` : null),
        readFailed: 'تعذر جلب بيانات التواصل',
        openFailed: 'تعذر فتح تطبيق واتساب',
        openFailedToast: 'تعذر فتح واتساب',
      })
    )
  }, [run, openOutsideApp, listingTitle])

  const phone = contactInfo ? contactInfo.phone ?? null : undefined

  return { busy: busyAction !== null, busyAction, error, phone, reveal, call, whatsApp, chat }
}
