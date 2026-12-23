/**
 * Builds canonical favorite key string: "<ENTITY_TYPE>:<entityId>"
 */
export function favoriteKey(type: string, id: string): string {
  return `${type}:${id}`
}
