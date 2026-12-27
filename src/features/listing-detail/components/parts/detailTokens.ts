import { Typography } from '../../../../constants/typography'
import { Colors } from '../../../../constants/colors'

/** The sizes of the page, from the approved drawing. */
export const DETAIL = {
  heroHeight: 300,
  /** An operator's cover, and how far their card stands over it. */
  coverHeight: 176,
  coverOverlap: 64,
  /** The folded header appears this far before the photo leaves the screen. */
  compactHeaderLead: 85,
  pageSide: 14,
  cardGap: 12,
  cardRadius: 16,
  cardPadding: 16,
  inner: 12,
} as const

/** The white card with its edge, as every part of the page is framed. */
export const detailFrame = {
  marginHorizontal: DETAIL.pageSide,
  padding: DETAIL.cardPadding,
  borderRadius: DETAIL.cardRadius,
  borderWidth: 1,
  borderColor: Colors.homeEdge,
  backgroundColor: Colors.white,
} as const

/** A box on a soft ground inside a card. */
export const softBox = {
  borderRadius: 12,
  borderWidth: 1,
  borderColor: Colors.cardDivider,
  backgroundColor: Colors.cardSoftSurface,
} as const

/** The same box for money. */
export const mintBox = { ...softBox, backgroundColor: Colors.cardMintSurface } as const

const rtl = { textAlign: 'left', writingDirection: 'rtl' } as const

/** The words of the page's cards. */
export const detailText = {
  title: { ...Typography.lead.heavy, color: Colors.cardTitle, ...rtl },
  body: { ...Typography.label.regular, color: Colors.cardBody, ...rtl },
  strong: { ...Typography.label.bold, color: Colors.cardTitle, ...rtl },
  muted: { ...Typography.small.regular, color: Colors.cardSecondary, ...rtl },
  link: { ...Typography.label.bold, color: Colors.primaryStrong, ...rtl },
} as const
