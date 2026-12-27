import { Typography } from '../../constants/typography'

/** The sizes of what a page shows in place of content, or beside it, shared by every page that has one. */
export const STATE = {
  /** From the screen's edge to a panel or a bar. */
  side: 16,
  width: 288,
  art: 208,
  smallArt: 88,
  title: Typography.heading.heavy,
  text: Typography.label.regular,
  button: 48,
  panel: { radius: 20, padding: 32 },
  loadingMore: 76,
  /** The bar over a page that says it is offline. */
  offline: { height: 44, radius: 14, icon: 28, text: Typography.label.bold, after: 10 },
}
