import { StyleSheet } from 'react-native'
import { Colors } from '../../../../constants/colors'
import { BROWSE } from '../../browseTokens'

const { sheet: SHEET } = BROWSE

/** What every row of the filters' sheet has: its line, its name and what it is set to. */
export const rowStyles = StyleSheet.create({
  block: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.cardDivider },
  name: { ...SHEET.title, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  value: { flexShrink: 1, ...SHEET.value, color: Colors.cardSecondary, writingDirection: 'rtl' },
  valueOn: { color: Colors.primaryStrong },
})
