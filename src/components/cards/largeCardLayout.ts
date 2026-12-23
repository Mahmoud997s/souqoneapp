import { StyleSheet } from 'react-native'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'
import { createShadow } from '../../constants/shadows'

/** Between two large cards in a list. */
export const LARGE_CARD_GAP = 14

/** A name over a place. A card without the name, or with its owner's buttons, keeps the height. */
export const LAST_ROW_HEIGHT = 39

/**
 * The large card's box and rows (his drawing, 430 wide). The card and its loading shape are both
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
    height: 224,
    backgroundColor: Colors.gray100Surface,
  },
  body: {
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  title: {
    marginTop: 2,
  },
  specs: {
    marginTop: 12,
  },
  lastRow: {
    minHeight: LAST_ROW_HEIGHT,
    justifyContent: 'center',
    marginTop: 12,
  },
})
