/** An object from outside the app (a server row, a saved copy): each field is checked where it is read. */
export type Fields = Readonly<Record<string, unknown>>

export function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The value's fields; anything that is not an object has none. */
export function fieldsOf(value: unknown): Fields {
  return isFields(value) ? value : {}
}

export function textField(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}

export function flagField(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined
}

/** A number, or a decimal the server wrote as text. */
export function numberField(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

export function textListField(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '')
}

/** The time as an ISO string; search hits send epoch milliseconds. */
export function timeField(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString()
  return textField(value)
}
