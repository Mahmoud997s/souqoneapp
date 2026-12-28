import { StyleSheet } from 'react-native'
import { Colors } from '../../../constants/colors'
import { createShadow } from '../../../constants/shadows'

/** The white box the slides' examples stand in. */
export const slideSurface = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    overflow: 'hidden',
    ...createShadow({ color: Colors.primaryDark, offsetY: 4, opacity: 0.05, radius: 5, elevation: 2 }),
  },
})
