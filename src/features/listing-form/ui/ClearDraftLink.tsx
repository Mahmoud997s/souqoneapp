import { Pressable, StyleSheet, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

export function ClearDraftLink({ onClear }: { onClear: () => void }) {
  return (
    <Pressable testID="clear-draft" accessibilityRole="button" onPress={onClear} style={s.link}>
      <Ionicons name="trash-outline" size={15} color={Colors.primaryStrong} />
      <Text style={s.word}>امسح وابدأ من جديد</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  link: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: Spacing.space2, minHeight: Spacing.touch },
  word: { ...Typography.label.heavy, color: Colors.primaryStrong },
})
