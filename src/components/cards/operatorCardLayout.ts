import { StyleSheet } from 'react-native'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'

/** How much of the screen one card takes in a row that swipes (his drawing: 366 of 430). */
const SLIDE_RATIO = 0.85

export const operatorSlideWidth = (windowWidth: number) => Math.round(windowWidth * SLIDE_RATIO)

export const OPERATOR_AVATAR_SIZE = 40

const LAST_ROW = {
  marginTop: 10,
  paddingTop: 10,
  borderTopWidth: 1,
  borderTopColor: Colors.border,
}

/** Built into both the operator's card and its loading shape, so the list does not jump when the real card arrives. */
export const operatorCardLayout = StyleSheet.create({
  card: {
    backgroundColor: CardSystem.glass.cardSolidBg,
    borderRadius: CardSystem.radius.outer,
    paddingVertical: 10,
    paddingHorizontal: 12,
    ...CardSystem.styles.border,
    ...CardSystem.styles.softShadow,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3.5,
    marginTop: 9,
    overflow: 'hidden',
  },
  contact: {
    flexDirection: 'row',
    gap: 8,
    ...LAST_ROW,
  },
  /** The owner's buttons, in the place of the contact buttons. */
  lastRow: LAST_ROW,
  contactButton: {
    flex: 1,
    height: 34,
    borderRadius: 12,
  },
})
