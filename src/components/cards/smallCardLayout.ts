import { StyleSheet } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { createShadow } from '../../constants/shadows'

/** Between two small cards, beside each other and under each other. */
export const SMALL_CARD_GAP = 10

/** One of two cards beside each other, drawn on a screen 430 wide. The card and its loading shape are both built from these. */
export const smallCardLayout = StyleSheet.create({
  card: {
    // As wide as half the row, and as tall as the card beside it.
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: CardSystem.radius.outer,
    ...CardSystem.styles.border,
    overflow: 'hidden',
    ...createShadow({ color: Colors.slateHeading, offsetY: 3, opacity: 0.04, radius: 6, elevation: 1 }),
  },
  photo: {
    height: 132,
    backgroundColor: Colors.gray100Surface,
  },
  body: {
    flexGrow: 1,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  specs: {
    marginTop: 2,
  },
  // On the bottom of the card, so the places of two cards are level.
  lastRow: {
    marginTop: 'auto',
  },
  /** The line over the place, and the space on both its sides. */
  lastRowLine: {
    marginTop: 7,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: Colors.cardDivider,
  },
})
