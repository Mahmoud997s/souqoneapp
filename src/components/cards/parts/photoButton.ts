import { StyleSheet } from 'react-native'
import { Colors } from '../../../constants/colors'
import { createShadow } from '../../../constants/shadows'

const SIZE = 36
const EDGE = 12
const GAP = 8

/** The round white buttons on a listing's photo. */
export const photoButton = StyleSheet.create({
  circle: {
    position: 'absolute',
    top: EDGE,
    end: EDGE,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    ...createShadow({ color: Colors.shadowBlack, offsetY: 1, opacity: 0.05, radius: 1, elevation: 1 }),
  },
  /** The second one, when the corner is taken. */
  second: {
    end: EDGE + SIZE + GAP,
  },
})

/** Each is pressed 44 wide, and two beside each other do not overlap. */
export const PHOTO_BUTTON_HIT_SLOP = GAP / 2
