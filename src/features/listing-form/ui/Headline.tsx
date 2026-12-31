import { StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'
import { look } from './look'

export function Headline({ title, sub, isCentred }: { title: string; sub: string; isCentred?: boolean }) {
  return (
    <View style={s.box}>
      <Text style={[s.title, isCentred && s.centred]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={[s.sub, isCentred && s.centred]}>{sub}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  box: { paddingHorizontal: Spacing.space1, paddingTop: 6, paddingBottom: 2 },
  title: { ...look.words, ...FormTypography.headline.heavy, color: Colors.primaryStrong },
  sub: { ...look.words, ...Typography.label.regular, color: Colors.cardSecondary },
  centred: { textAlign: 'center' },
})
