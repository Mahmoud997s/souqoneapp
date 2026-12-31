import { StyleSheet, Switch, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { IconName } from '../form/types'
import { IconTile } from './FormCard'
import { look } from './look'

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
      <Switch
        testID={`switch-${name}`}
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: Colors.browseSwitchOff, true: Colors.primaryStrong }}
      />
    </View>
  )
}

const s = StyleSheet.create({
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  words: { flex: 1 },
  title: { ...look.words, ...Typography.body.heavy, color: Colors.cardTitle },
  hint: { ...look.words, ...Typography.tiny.regular, color: Colors.cardSecondary },
})
