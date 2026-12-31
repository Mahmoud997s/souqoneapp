import { CONTENT_BLOCKED_FIELD_MESSAGE_AR } from '../../../utils/termsAndContentErrors'

export interface MappedBackendErrors {
  fieldErrors: Record<string, string>
  firstInvalidStep: number | null
}

export interface BackendErrorFields {
  /** The step each field is asked for in. */
  steps: Readonly<Record<string, number>>
  /** What a field says when the server's message cannot be shown under it. */
  fallbacks: Readonly<Record<string, string>>
  /** Which field an Arabic message that names none speaks of. */
  patterns: readonly (readonly [RegExp, string])[]
}

interface FieldNames {
  /** The form field a name from the server means, whatever its letter case. */
  formField: (name: string) => string | undefined
  fallbackFor: (field: string) => string
}

type Body = Record<string, unknown>

const isObject = (value: unknown): value is Body => typeof value === 'object' && value !== null

const hasText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0

/** An Axios error carries the body in response.data; a body can also be passed as it is. */
function responseBody(error: Body): Body {
  const data = isObject(error.response) ? error.response.data : undefined
  return isObject(data) ? data : error
}

/** `fieldErrors` as the server sends it: a list of entries, or an object keyed by field. */
function structuredErrors(fieldErrors: unknown): [name: string, message: string | undefined][] {
  if (Array.isArray(fieldErrors)) {
    return fieldErrors.filter(isObject).flatMap((entry) => {
      if (typeof entry.field !== 'string') return []
      const ownMessage = hasText(entry.message) ? entry.message : undefined
      const message = entry.code === 'CONTENT_BLOCKED' ? CONTENT_BLOCKED_FIELD_MESSAGE_AR : ownMessage
      return [[entry.field, message]]
    })
  }
  if (!isObject(fieldErrors)) return []
  return Object.entries(fieldErrors).map(([name, message]) => [name, hasText(message) ? message : undefined])
}

function plainMessages(message: unknown): string[] {
  const list = Array.isArray(message) ? message : [message]
  return list.filter((item): item is string => typeof item === 'string')
}


/** Puts a message that names no field in a structured way under the field it speaks of. */
function addPlainMessage(
  fieldErrors: Record<string, string>,
  message: string,
  names: FieldNames,
  patterns: BackendErrorFields['patterns'],
): void {
  // "fieldName must be ..." or "fieldName should not be empty"
  const named = message.match(/^([a-zA-Z0-9_]+)\s+/)
  const field = named ? names.formField(named[1]) : undefined
  if (field && !fieldErrors[field]) {
    fieldErrors[field] = names.fallbackFor(field)
    return
  }
  const match = patterns.find(([pattern]) => pattern.test(message))
  if (match && !fieldErrors[match[1]]) fieldErrors[match[1]] = message
}

/**
 * A section's reading of a NestJS 400 answer (field entries from the allowlist, and ValidationPipe
 * sentences): the error under each of its fields, and the first step that needs correction.
 */
export function createBackendErrorMapper({ steps, fallbacks, patterns }: BackendErrorFields) {
  const lowercase = new Map(Object.keys(steps).map((key) => [key.toLowerCase(), key]))
  const names: FieldNames = {
    formField: (name) => (steps[name] !== undefined ? name : lowercase.get(name.toLowerCase())),
    fallbackFor: (field) => fallbacks[field] ?? 'قيمة غير صالحة',
  }

  return (errorResponse: unknown): MappedBackendErrors => {
    const fieldErrors: Record<string, string> = {}
    if (!isObject(errorResponse)) return { fieldErrors, firstInvalidStep: null }

    const body = responseBody(errorResponse)
    for (const [name, message] of structuredErrors(body.fieldErrors)) {
      const field = names.formField(name)
      if (field && !fieldErrors[field]) fieldErrors[field] = message ?? names.fallbackFor(field)
    }
    plainMessages(body.message).forEach((message) => addPlainMessage(fieldErrors, message, names, patterns))

    const invalid = Object.keys(fieldErrors).map((field) => steps[field]).filter((step) => step !== undefined)
    return { fieldErrors, firstInvalidStep: invalid.length > 0 ? Math.min(...invalid) : null }
  }
}
