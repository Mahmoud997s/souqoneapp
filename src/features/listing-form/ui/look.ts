import { StyleSheet } from 'react-native'
import { Colors } from '../../../constants/colors'
import { createShadow } from '../../../constants/shadows'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'

/** What the add and edit forms share of their design. */
export const FORM_CARD_RADIUS = 22
export const FIELD_HEIGHT = 52
export const FIELD_RADIUS = 15
export const FIELD_EDGE = 1.3

export const cardShadow = createShadow({ color: Colors.primaryDark, offsetY: 4, opacity: 0.06, radius: 10, elevation: 2 })
export const liftShadow = createShadow({ color: Colors.primaryDark, offsetY: 10, opacity: 0.12, radius: 15, elevation: 6 })
/** Under a chosen pill. */
export const chosenShadow = createShadow({ color: Colors.primaryStrong, offsetY: 4, opacity: 0.22, radius: 5, elevation: 2, tintAndroid: true })
/** Under the chosen part of a segmented bar. */
export const segmentShadow = createShadow({ color: Colors.primaryStrong, offsetY: 4, opacity: 0.25, radius: 5, elevation: 2, tintAndroid: true })
export const mainShadow = createShadow({ color: Colors.primaryStrong, offsetY: 6, opacity: 0.28, radius: 8, elevation: 3, tintAndroid: true })

/** Arabic words that start at the right in the app's forced RTL layout. */
const words = { textAlign: 'left', writingDirection: 'rtl' } as const

export const look = StyleSheet.create({
  card: {
    padding: Spacing.space4,
    borderRadius: FORM_CARD_RADIUS,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
    ...cardShadow,
  },
  /** The box of anything that is typed in. */
  field: {
    minHeight: FIELD_HEIGHT,
    borderRadius: FIELD_RADIUS,
    borderWidth: FIELD_EDGE,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  /** A dashed box that asks for pictures. */
  drop: {
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space4,
    borderRadius: 24,
    borderWidth: 1.8,
    borderStyle: 'dashed',
    borderColor: Colors.formDash,
    backgroundColor: Colors.surface,
  },
  wrong: { borderColor: Colors.error },
  wrongFill: { borderColor: Colors.error, backgroundColor: Colors.dangerBg },
  words,
  cardTitle: { ...words, ...FormTypography.card.heavy, color: Colors.cardTitle },
  label: { ...words, ...Typography.label.bold, color: Colors.cardTitle },
  note: { ...FormTypography.caption.regular, color: Colors.cardSecondary },
  meta: { ...words, ...Typography.small.regular, color: Colors.cardSecondary },
})
