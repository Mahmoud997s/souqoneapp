import { StyleSheet } from 'react-native'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'

/** How a message looks: whose side it stands on, its bubble and its words. */
export const bubbleStyles = StyleSheet.create({
  msgOwn: { alignItems: 'flex-start' },
  msgOther: { alignItems: 'flex-end' },
  msgBubble: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
    flexShrink: 1,
    minWidth: 64,
    borderRadius: 14,
  },
  msgBubbleOwn: {
    backgroundColor: Colors.chatOwnBubbleBg,
  },
  msgBubbleOther: {
    backgroundColor: Colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  msgTxt: {
    ...Typography.body.regular,
    color: Colors.primaryDeep,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
