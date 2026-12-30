import type { TextStyle, ViewStyle } from 'react-native'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

/** The card at the top of the account page and of a seller's page: the person, then what is about them. */
export const heroCardStyles = {
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    borderRadius: Radius.lg,
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.cardMintSurface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photo: { width: 56, height: 56 },
  letter: { ...Typography.large.heavy, color: Colors.primaryStrong },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space1 },
  name: { flexShrink: 1, ...Typography.title.heavy, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
} satisfies Record<string, ViewStyle | TextStyle>
