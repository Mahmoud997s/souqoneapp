import { StyleSheet } from 'react-native'
import { Colors } from '../../constants/colors'
import { largeCardLayout } from './largeCardLayout'

/** How much of the screen one card takes in a row that swipes (his drawing: 366 of 430). */
const SLIDE_RATIO = 0.85

export const operatorSlideWidth = (windowWidth: number) => Math.round(windowWidth * SLIDE_RATIO)

export const OPERATOR_AVATAR_SIZE = 40

/** The large card's frame round a person and not a photo. Built into both the card and its loading shape, so the list does not jump. */
export const operatorCardLayout = StyleSheet.create({
  card: {
    ...largeCardLayout.card,
    paddingTop: 12,
    paddingHorizontal: 14,
  },
  top: {
    minHeight: OPERATOR_AVATAR_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  facts: {
    // Kept when there is no fact, so cards in a row are as tall as each other.
    minHeight: 20,
    marginTop: 10,
  },
  /** Down to the card's edge. Its height is its own, so a card is as tall with its buttons, its owner's or none. */
  lastRow: {
    minHeight: 54,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.cardDivider,
  },
  contactButton: {
    width: 86,
    height: 32,
    borderRadius: 16,
  },
})
