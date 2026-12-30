import { useCallback, useEffect, useState } from 'react'
import { router } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { authApi } from '../../../api/auth'
import { usersApi } from '../../../api/users'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import { dialogService } from '../../../store/dialogStore'
import type { User } from '../../../types/auth.types'
import { deletionErrorMessage, isConfirmationPhrase } from '../model/deletion'
import { useDeletionReauth, type ReauthMethod } from './useDeletionReauth'
import { keepingPresses } from '../../../utils/switchPresses'

/** Asks the server how this account proves itself, sends the request and signs out. */
export function useDeleteAccount() {
  const user = useAuthStore((s) => s.user)
  const [status, setStatus] = useState<'loading' | 'failed' | 'ready'>('loading')
  const [method, setMethod] = useState<ReauthMethod>(user?.deletionReauthMethod || 'confirmation')
  const [confirmation, setConfirmation] = useState('')
  const [left, setLeft] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const reauth = useDeletionReauth(method)

  const load = useCallback(async () => {
    setStatus('loading')
    const withPresses = keepingPresses()
    try {
      const res = await authApi.me()
      const data: Partial<User> & { user?: User } = res.data
      const fresh = data?.user ?? data
      if (fresh) {
        useAuthStore.getState().updateUser(withPresses(fresh))
        if (fresh.deletionReauthMethod) setMethod(fresh.deletionReauthMethod)
      }
      setStatus('ready')
    } catch {
      setStatus('failed')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const phraseMatches = isConfirmationPhrase(confirmation)
  const canSubmit = phraseMatches && reauth.isReady && !submitting

  const send = async () => {
    setSubmitting(true)
    try {
      await usersApi.deleteAccount({ confirmation: confirmation.trim(), ...reauth.proof() })
      dialogService.alert(
        'تم استلام الطلب',
        'تم استلام طلب حذف حسابك. ستصلك رسالة على بريدك الإلكتروني بالتفاصيل.',
        'success',
      )
      // The tokens go first, so that signing out sends the server nothing more.
      await SecureStore.deleteItemAsync('accessToken')
      await SecureStore.deleteItemAsync('refreshToken')
      await useAuthStore.getState().logout()
      router.replace(loginRoute())
    } catch (err: unknown) {
      if (method === 'apple') reauth.forgetApple()
      dialogService.alert('خطأ', deletionErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const submit = () => {
    if (!canSubmit) return
    dialogService.confirm(
      'حذف الحساب',
      'هل أنت متأكد تماماً من رغبتك في تقديم طلب حذف حسابك؟',
      send,
      'حذف حسابي',
      'إلغاء',
      true,
    )
  }

  return {
    status,
    load,
    method,
    reauth,
    confirmation,
    setConfirmation,
    leaveConfirmation: () => setLeft(true),
    phraseRefused: left && confirmation.trim().length > 0 && !phraseMatches,
    scheduledAt: user?.deletionScheduledAt ?? null,
    canSubmit,
    submitting,
    submit,
  }
}
