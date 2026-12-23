/** Label for a code when the map has it, otherwise the value as given (including undefined). */
export function labelOrValue<T>(labels: Record<string, string>, value: T): string | T {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(labels, value)
    ? labels[value]
    : value
}
