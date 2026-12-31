/** What a typed field sends: nothing when it is left empty. */
export const optionalText = (value: string | undefined) => value?.trim() || undefined
export const optionalNumber = (value: string | undefined) =>
  value && !isNaN(Number(value)) ? Number(value) : undefined
/** The list with `value` added, or taken out where it is already there. */
export const toggled = (list: readonly string[], value: string) =>
  list.includes(value) ? list.filter((other) => other !== value) : [...list, value]
