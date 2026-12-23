import { StyleSheet } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { createShadow } from '../../constants/shadows'

/** The card of a row that swipes, drawn on a screen 430 wide. The card and its loading shape are both built from these. */
export const rowCardLayout = StyleSheet.create({
  card: {
    width: 218,
    // Every card of a row is as tall as its tallest.
    flexGrow: 1,
    backgroundColor: Colors.white,
    borderRadius: 14,
    ...CardSystem.styles.border,
    overflow: 'hidden',
    ...createShadow({ color: Colors.slateHeading, offsetY: 2, opacity: 0.03, radius: 4, elevation: 1 }),
  },
  photo: {
    height: 148,
    backgroundColor: Colors.gray100Surface,
  },
  body: {
    flexGrow: 1,
    padding: 12,
  },
  title: {
    marginTop: 3,
  },
  // On the bottom of the card, so the buttons of a row are level.
  lastRow: {
    marginTop: 'auto',
  },
  /** The line over the last row, and the space on both its sides. */
  lastRowLine: {
    marginTop: 9,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: Colors.cardDivider,
  },
})
