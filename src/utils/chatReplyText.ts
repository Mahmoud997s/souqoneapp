/**
 * Chat reply wire format helpers (D-521).
 *
 * A reply message is stored as `[REPLY|<id>|<sender>|<quote>]\n<body>`.
 * Older messages may carry extra shapes (a nested header inside the quote, a quote
 * containing `|`, or a header with no body), so parsing is deliberately tolerant.
 * Every screen that reads message content for display (bubble, conversation list
 * preview, search, copy) must go through these helpers.
 */

export interface ParsedMessageText {
  isReply: boolean
  replyId?: string
  replySender?: string
  replyText?: string
  text: string
}

const REPLY_PREFIX = '[REPLY|'
const REPLY_FALLBACK_LABEL = 'رد على رسالة'

/** Removes the header of a reply that was embedded as a quote (legacy nested shape). */
function cleanNestedQuote(quote: string): string {
  const trimmed = quote.trim()
  if (!trimmed.startsWith(REPLY_PREFIX)) return trimmed
  // A nested header ends at the first `]` followed by a space; a header cut by the
  // old 100-char limit has no closing bracket and carries no readable text.
  const end = trimmed.indexOf('] ')
  if (end < 0) return ''
  return cleanNestedQuote(trimmed.slice(end + 2))
}

export function parseMessageText(content?: string | null): ParsedMessageText {
  if (!content) return { isReply: false, text: '' }
  if (!content.startsWith(REPLY_PREFIX)) return { isReply: false, text: content }

  let header: string
  let text: string
  const split = content.indexOf(']\n')
  if (split >= 0) {
    header = content.slice(0, split + 1)
    text = content.slice(split + 2)
  } else if (content.endsWith(']')) {
    header = content
    text = ''
  } else {
    return { isReply: false, text: content }
  }

  const parts = header.slice(1, -1).split('|')
  if (parts.length < 4) return { isReply: false, text: content }
  return {
    isReply: true,
    replyId: parts[1],
    replySender: parts[2],
    replyText: cleanNestedQuote(parts.slice(3).join('|')),
    text,
  }
}

/** The text a person should read for a message: no reply header. */
export function getMessageDisplayText(content?: string | null): string {
  return parseMessageText(content).text
}

/** One-line preview for the conversation list. */
export function getMessagePreviewText(content?: string | null): string {
  const parsed = parseMessageText(content)
  if (!parsed.isReply) return parsed.text
  const body = parsed.text.replace(/\s+/g, ' ').trim()
  if (body) return body
  return parsed.replyText || REPLY_FALLBACK_LABEL
}

/** Quote stored in a new reply header: clean text, never contains `|`, `[`, `]` or newlines. */
export function sanitizeReplyQuote(text: string): string {
  return getMessageDisplayText(text)
    .replace(/[\r\n]+/g, ' ')
    .replace(/[|[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 100)
}
