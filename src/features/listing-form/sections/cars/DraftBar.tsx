import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../../constants/colors'
import { Radius } from '../../../../constants/radius'
import { Spacing } from '../../../../constants/spacing'
import { Typography } from '../../../../constants/typography'

/** Says the draft is kept, and offers to start over. */
export function DraftBar({ onClear }: { onClear?: () => void }) {
  return (
    <View style={s.bar}>
      <View style={s.saved}>
        <View style={s.dot} />
        <Text style={s.savedWord}>تُحفظ تلقائياً</Text>
      </View>
      {onClear ? (
        <Pressable testID="clear-draft" accessibilityRole="button" onPress={onClear} style={s.clear}>
          <Text style={s.clearWord}>امسح وابدأ من جديد</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.space2 },
  saved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space1,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.primary },
  savedWord: { ...Typography.tiny.bold, color: Colors.textMuted },
  clear: { minHeight: Spacing.touch, justifyContent: 'center', paddingHorizontal: Spacing.space2 },
  clearWord: { ...Typography.small.bold, color: Colors.error },
})
