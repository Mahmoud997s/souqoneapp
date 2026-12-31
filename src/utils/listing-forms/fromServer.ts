/** How a published ad's values are written into a form. */

export const typed = (value: number | string | null | undefined) =>
  value === null || value === undefined ? '' : String(value)

/** An amount of zero is the server's "none". */
export const amount = (value: number | string | null | undefined) => (Number(value) ? String(value) : '')

export const coordinate = (value: number | string | null | undefined) => (value != null ? Number(value) : null)

/** Original or aftermarket as the form's two choices; an ad that never said chooses neither. */
export const originalChoice = (value: boolean | null | undefined) =>
  typeof value === 'boolean' ? (`${value}` as const) : ''
