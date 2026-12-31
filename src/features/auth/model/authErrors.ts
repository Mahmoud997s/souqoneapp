import { router } from 'expo-router'
import { useBlockedStore } from '../../../store/blockedStore'
import { getApiFieldErrors, getFieldSentence } from '../../../utils/apiError'
import { extractAuthHttpError } from './authPayloads'

/** Sends a banned or suspended account to its page. True when it did. */
export function redirectIfAccountBlocked(err: unknown): boolean {
  const { status, code, suspendedUntil } = extractAuthHttpError(err)
  if (status !== 403 || (code !== 'ACCOUNT_BANNED' && code !== 'ACCOUNT_SUSPENDED')) return false
  useBlockedStore.getState().setBlocked({ code, suspendedUntil })
  router.replace('/(auth)/account-blocked')
  return true
}

interface RefusalBody {
  response?: { data?: unknown }
}

/**
 * The messages to put under a form's fields, from the fields the server names in its refusal.
 * `ownText` holds each of the form's fields with what to say under it when the server's sentence
 * was not written for it. Empty when the server named none of them.
 */
export function refusedFields(err: unknown, ownText: Readonly<Record<string, string>>): Record<string, string> {
  const written = getFieldSentence((err as RefusalBody | null | undefined)?.response?.data)
  return Object.fromEntries(
    getApiFieldErrors(err)
      .filter(({ field }) => field in ownText)
      .map(({ field }) => [field, written?.field === field ? written.text : ownText[field]]),
  )
}
