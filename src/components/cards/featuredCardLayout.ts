import { StyleSheet } from 'react-native'
import { Colors } from '../../constants/colors'
import { createShadow } from '../../constants/shadows'
import { rowCardLayout } from './rowCardLayout'

export const FEATURED_CARD_WIDTH = 244
export const FEATURED_CARD_RADIUS = 22
export const FEATURED_PHOTO_HEIGHT = 178
const EDGE = 2.5

/** A quick pick's card (his drawing, 430 wide): a row's card in a coloured edge that glows. */
export const featuredCardLayout = StyleSheet.create({
  /** The coloured edge. The card stands inside it. */
  frame: {
    width: FEATURED_CARD_WIDTH,
    flexGrow: 1,
    padding: EDGE,
    borderRadius: FEATURED_CARD_RADIUS,
    ...createShadow({ color: Colors.primaryStrong, offsetY: 6, opacity: 0.2, radius: 11, elevation: 6, tintAndroid: true }),
  },
  edge: {
    borderRadius: FEATURED_CARD_RADIUS,
    overflow: 'hidden',
  },
  card: {
    flexGrow: 1,
    borderRadius: FEATURED_CARD_RADIUS - EDGE,
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  photo: {
    height: FEATURED_PHOTO_HEIGHT,
    backgroundColor: Colors.cardSoftSurface,
  },
  body: rowCardLayout.body,
  lastRow: rowCardLayout.lastRow,
})
