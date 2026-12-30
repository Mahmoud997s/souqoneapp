import type { ViewStyle } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'

/** The box of a notification and of the loading boxes that stand in for one. */
export const cardFrame: ViewStyle = {
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: Spacing.space3,
  padding: Spacing.space3,
  borderRadius: Radius.lg,
  borderWidth: 1,
  borderColor: Colors.homeEdge,
  backgroundColor: Colors.white,
}

/** The square that holds a notification's icon. */
export const tileFrame: ViewStyle = { width: 34, height: 34, borderRadius: 10 }
