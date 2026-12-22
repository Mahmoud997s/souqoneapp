/**
 * A field of a value that came from the server untyped (a nested `user`, a card's `raw` row),
 * when the value is an object that has it. The caller checks the field's type.
 */
export function readObjectField(value: unknown, key: string): unknown {
  return value && typeof value === 'object' && key in value ? Reflect.get(value, key) : undefined
}
