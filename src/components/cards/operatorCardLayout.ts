import { StyleSheet } from 'react-native'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'
import { largeCardLayout } from './largeCardLayout'

/** How much of the screen one card takes in a row that swipes: the edge of the next one shows. */
const SLIDE_RATIO = 0.85

export const operatorSlideWidth = (windowWidth: number) => Math.round(windowWidth * SLIDE_RATIO)

export const OPERATOR_AVATAR_SIZE = 40

/** The large card's frame round a person and not a photo. Built into both the card and its loading shape, so the list does not jump. */
export const operatorCardLayout = StyleSheet.create({
  card: {
    ...largeCardLayout.card,
    paddingTop: 9,
    paddingHorizontal: 14,
  },
  top: {
    minHeight: Typography.lead.heavy.lineHeight + Typography.tiny.regular.lineHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  facts: {
    // Kept when there is no fact, so cards in a row are as tall as each other.
    minHeight: Typography.label.regular.lineHeight,
    marginTop: 7,
  },
  /** Down to the card's edge. Its height is its own, so a card is as tall with its buttons, its owner's or none. */
  lastRow: {
    minHeight: 54,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.cardDivider,
  },
  /** Room for the whole wage, which gives way only once the buttons are as narrow as they go. */
  priceSide: {
    flexGrow: 1,
    flexShrink: 1,
  },
  contactButton: {
    width: 86,
    // The icon and the longest word, "محادثة", at the largest text a card allows.
    minWidth: 68,
    flexShrink: 1000,
    height: 32,
    borderRadius: 16,
  },
})
