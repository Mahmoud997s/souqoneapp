import { router } from 'expo-router'
import { useBlockedStore } from '../../../store/blockedStore'
import { HAS_ARABIC_TEXT, extractAuthHttpError } from '../../../utils/authPayloads'

/** Sends a banned or suspended account to its page. True when it did. */
export function redirectIfAccountBlocked(err: unknown): boolean {
  const { status, code, suspendedUntil } = extractAuthHttpError(err)
  if (status !== 403 || (code !== 'ACCOUNT_BANNED' && code !== 'ACCOUNT_SUSPENDED')) return false
  useBlockedStore.getState().setBlocked({ code, suspendedUntil })
  router.replace('/(auth)/account-blocked')
  return true
}

interface RefusalBody {
  response?: { data?: { fieldErrors?: unknown; message?: unknown } }
}

/** The server's sentence, when it says exactly one and says it in Arabic. */
function onlySentence(message: unknown): string | undefined {
  const sentence = Array.isArray(message) && message.length === 1 ? message[0] : message
  return typeof sentence === 'string' && HAS_ARABIC_TEXT.test(sentence) ? sentence : undefined
}

function namedFields(fieldErrors: unknown): string[] {
  if (!Array.isArray(fieldErrors)) return []
  return fieldErrors.flatMap((item: { field?: unknown } | null) => (typeof item?.field === 'string' ? [item.field] : []))
}

/**
 * The messages to put under a form's fields, from the fields the server names in its refusal.
 * `ownText` holds each of the form's fields with what to say under it when the server's sentence
 * cannot be matched to one field. Empty when the server named none of them.
 */
export function refusedFields(err: unknown, ownText: Readonly<Record<string, string>>): Record<string, string> {
  const data = (err as RefusalBody | null | undefined)?.response?.data
  const fields = [...new Set(namedFields(data?.fieldErrors))]
  const sentence = fields.length === 1 ? onlySentence(data?.message) : undefined
  return Object.fromEntries(
    fields.filter((field) => field in ownText).map((field) => [field, sentence ?? ownText[field]]),
  )
}
