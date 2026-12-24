import { StyleSheet } from 'react-native'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'
import { createShadow } from '../../constants/shadows'
import { Typography } from '../../constants/typography'

/** Between two large cards in a list. */
export const LARGE_CARD_GAP = 14

export const SELLER_PHOTO_SIZE = 30

/** A name over a place. A card without the name, or with its owner's buttons, keeps the height. */
export const LAST_ROW_HEIGHT = Typography.label.bold.lineHeight + Typography.small.regular.lineHeight
const LAST_ROW_TOP = { line: 1, space: 9 }

/**
 * The large card's box and rows, drawn on a screen 430 wide. The card and its loading shape are both
 * built from these, so the list does not jump when the real card arrives.
 */
export const largeCardLayout = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: CardSystem.radius.outer,
    ...CardSystem.styles.border,
    overflow: 'hidden',
    ...createShadow({ color: Colors.slateHeading, offsetY: 3, opacity: 0.04, radius: 6, elevation: 1 }),
  },
  photo: {
    // The shape most photos are taken in, so little of them is cut.
    aspectRatio: 4 / 3,
    backgroundColor: Colors.gray100Surface,
  },
  body: {
    paddingTop: 11,
    paddingHorizontal: 16,
    paddingBottom: 9,
  },
  specs: {
    marginTop: 4,
  },
  lastRow: {
    minHeight: LAST_ROW_TOP.line + LAST_ROW_TOP.space + LAST_ROW_HEIGHT,
    marginTop: 9,
    paddingTop: LAST_ROW_TOP.space,
    borderTopWidth: LAST_ROW_TOP.line,
    borderTopColor: Colors.cardDivider,
  },
})
