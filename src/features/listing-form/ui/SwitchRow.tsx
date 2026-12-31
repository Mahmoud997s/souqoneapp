import { StyleSheet, Switch, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { IconName } from '../form/types'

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
      <View style={s.icon}>
        <Ionicons name={icon} size={18} color={Colors.primaryStrong} />
      </View>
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
  icon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.paleMint,
  },
  words: { flex: 1 },
  title: { ...Typography.body.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  hint: { ...Typography.tiny.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
})
