/** What a typed field sends: nothing when it is left empty. */
export const optionalText = (value: string | undefined) => value?.trim() || undefined
export const optionalNumber = (value: string | undefined) =>
  value && !isNaN(Number(value)) ? Number(value) : undefined
