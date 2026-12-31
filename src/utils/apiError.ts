/**
 * Typed readers for API errors (axios or any error carrying `response`).
 * They narrow the shape at runtime, so callers never cast the error.
 *
 * The server sends validation errors as
 * `{ statusCode: 400, message, fieldErrors: [{ field, code }], messageField? }`.
 */

export type ApiFieldError = { field: string; code: string }

function readResponse(err: unknown): object | undefined {
  if (!err || typeof err !== 'object' || !('response' in err)) return undefined
  const response = err.response
  return response && typeof response === 'object' ? response : undefined
}

/** The HTTP status of the error's response, if any. */
export function getApiErrorStatus(err: unknown): number | undefined {
  const response = readResponse(err)
  if (!response || !('status' in response)) return undefined
  return typeof response.status === 'number' ? response.status : undefined
}

/** The listing changed on another device since this one read it (HTTP 409). */
export function isOptimisticLockError(err: unknown): boolean {
  return getApiErrorStatus(err) === 409
}

function isApiFieldError(item: unknown): item is ApiFieldError {
  return (
    typeof item === 'object' &&
    item !== null &&
    'field' in item &&
    typeof item.field === 'string' &&
    'code' in item &&
    typeof item.code === 'string'
  )
}

/** The `fieldErrors` array of a 400 response, or an empty list. */
export function getApiFieldErrors(err: unknown): ApiFieldError[] {
  const response = readResponse(err)
  if (!response || !('data' in response)) return []
  const data = response.data
  if (!data || typeof data !== 'object' || !('fieldErrors' in data)) return []
  const raw = data.fieldErrors
  if (!Array.isArray(raw)) return []
  return raw.filter(isApiFieldError).map((e) => ({ field: e.field, code: e.code }))
}

/**
 * The server's sentence and the field it was written for, where the answer's body says so
 * (`messageField`). Any other sentence may be general or about another field.
 */
export function getFieldSentence(body: unknown): { field: string; text: string } | undefined {
  if (!body || typeof body !== 'object' || !('messageField' in body) || !('message' in body)) return undefined
  const { messageField, message } = body
  if (typeof messageField !== 'string' || typeof message !== 'string' || !message.trim()) return undefined
  return { field: messageField, text: message }
}

/** True when the response is a 400 with the given field error code. */
export function hasApiFieldError(err: unknown, field: string, code: string): boolean {
  if (getApiErrorStatus(err) !== 400) return false
  return getApiFieldErrors(err).some((e) => e.field === field && e.code === code)
}

/** The machine code of an error response (`data.code`, or `data.message.code` for nested bodies). */
export function getApiErrorCode(err: unknown): string | undefined {
  const response = readResponse(err)
  if (!response || !('data' in response)) return undefined
  const data = response.data
  if (!data || typeof data !== 'object') return undefined
  if ('code' in data && typeof data.code === 'string') return data.code
  if ('message' in data && data.message && typeof data.message === 'object') {
    const nested = data.message
    if ('code' in nested && typeof nested.code === 'string') return nested.code
  }
  return undefined
}
