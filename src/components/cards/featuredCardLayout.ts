import { PixelRatio, StyleSheet } from 'react-native'
import { Colors } from '../../constants/colors'
import { createShadow } from '../../constants/shadows'
import { rowCardLayout } from './rowCardLayout'

export const FEATURED_CARD_WIDTH = 244
export const FEATURED_CARD_RADIUS = 22
export const FEATURED_PHOTO_HEIGHT = 178
/** Thin, and in whole pixels, so its four sides are equally thick. */
const EDGE = PixelRatio.roundToNearestPixel(1.4)

/** The card of the home's own rows, drawn on a screen 430 wide: a row's card in a thin coloured edge. */
export const featuredCardLayout = StyleSheet.create({
  /** The coloured edge. The card stands inside it. */
  frame: {
    width: FEATURED_CARD_WIDTH,
    flexGrow: 1,
    padding: EDGE,
    borderRadius: FEATURED_CARD_RADIUS,
  },
  /** Round a quick pick. */
  glow: createShadow({ color: Colors.primaryStrong, offsetY: 6, opacity: 0.2, radius: 11, elevation: 6, tintAndroid: true }),
  edge: {
    borderRadius: FEATURED_CARD_RADIUS,
    overflow: 'hidden',
    backgroundColor: Colors.primary,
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
