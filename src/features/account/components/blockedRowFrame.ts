import type { TextStyle, ViewStyle } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'

export const BLOCKED_AVATAR = 36

/** The rows of the list are one white card: each draws its sides, the first and the last close it. */
export const blockedRowFrame = {
  row: { paddingHorizontal: Spacing.space4, backgroundColor: Colors.white, borderColor: Colors.homeEdge, borderStartWidth: 1, borderEndWidth: 1 },
  first: { borderTopWidth: 1, borderTopStartRadius: Radius.lg, borderTopEndRadius: Radius.lg },
  last: { borderBottomWidth: 1, borderBottomStartRadius: Radius.lg, borderBottomEndRadius: Radius.lg },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3, minHeight: 56, paddingVertical: Spacing.space2 },
  divided: { borderTopWidth: 1, borderTopColor: Colors.cardDivider },
} satisfies Record<string, ViewStyle | TextStyle>
