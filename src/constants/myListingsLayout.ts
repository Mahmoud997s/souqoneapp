import { Spacing } from './spacing'

/** The "add listing" button that floats over my listings. */
export const MY_LISTINGS_FAB_SIZE = 56
export const MY_LISTINGS_FAB_BOTTOM_OFFSET = 20

/** Space under the last listing, so the floating button never covers it. */
export const getMyListingsBottomPadding = (bottomInset: number): number =>
  bottomInset + MY_LISTINGS_FAB_SIZE + MY_LISTINGS_FAB_BOTTOM_OFFSET + Spacing.space6
