/** The row itself, whether the server sends it bare or under `data`. */
export function unwrapApiData<T = unknown>(res: T | { data: T }): T {
  if (res && typeof res === 'object' && 'data' in res && (res as { data?: T }).data !== undefined) {
    return (res as { data: T }).data
  }
  return res as T
}
