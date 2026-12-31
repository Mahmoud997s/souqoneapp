import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { FormTypography } from '../../../constants/typography'
import { look } from './look'

interface CounterProps {
  name: string
  label: string
  value: string
  min: number
  /** What the first press gives. */
  start: number
  onChange: (value: string) => void
}

/** A small whole number, raised and lowered by one. Below the least it is empty again. */
export function Counter({ name, label, value, min, start, onChange }: CounterProps) {
  const step = (by: number) => {
    const next = value === '' ? start : Number(value) + by
    onChange(next < min ? '' : String(next))
  }
  return (
    <View style={s.box}>
      <Pressable testID={`more-${name}`} accessibilityRole="button" accessibilityLabel={`زيادة ${label}`} onPress={() => step(1)} style={s.button}>
        <FormIcon name="plus" size={18} stroke={2.4} color={Colors.primaryStrong} />
      </Pressable>
      <Text testID={`value-${name}`} style={s.value}>
        {value || '—'}
      </Text>
      <Pressable testID={`less-${name}`} accessibilityRole="button" accessibilityLabel={`تقليل ${label}`} onPress={() => step(-1)} style={s.button}>
        <FormIcon name="minus" size={18} stroke={2.4} color={Colors.primaryStrong} />
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  box: { ...look.field, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 3 },
  button: {
    width: Spacing.touch,
    height: Spacing.touch,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
  value: { ...FormTypography.section.heavy, color: Colors.cardTitle },
})
