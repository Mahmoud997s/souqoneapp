import { StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

export function Headline({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={s.box}>
      <Text style={s.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={s.sub}>{sub}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  box: { paddingHorizontal: Spacing.space1 },
  title: { ...Typography.large.heavy, color: Colors.primaryStrong, textAlign: 'left', writingDirection: 'rtl' },
  sub: { ...Typography.label.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
})
