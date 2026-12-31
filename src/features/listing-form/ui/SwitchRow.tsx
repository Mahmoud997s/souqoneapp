import { StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'
import type { IconName } from '../form/types'
import { IconTile } from './FormCard'
import { look } from './look'
import { Toggle } from './Toggle'

interface SwitchRowProps {
  name: string
  title: string
  hint: string
  icon: IconName
  value: boolean
  onChange: (value: boolean) => void
}

export function SwitchRow({ name, title, hint, icon, value, onChange }: SwitchRowProps) {
  return (
    <View style={s.row}>
      <IconTile icon={icon} />
      <View style={s.words}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.hint}>{hint}</Text>
      </View>
      <Toggle testID={`switch-${name}`} label={title} value={value} onChange={onChange} />
    </View>
  )
}

const s = StyleSheet.create({
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  words: { flex: 1 },
  title: { ...look.words, ...Typography.body.heavy, color: Colors.cardTitle },
  hint: { ...look.words, ...FormTypography.caption.regular, color: Colors.cardSecondary },
})
