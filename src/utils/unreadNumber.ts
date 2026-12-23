/** The number on a bell, a tab or a chat with unread items. */
export function unreadNumber(count: number): string {
  return count > 99 ? '99+' : String(count)
}
