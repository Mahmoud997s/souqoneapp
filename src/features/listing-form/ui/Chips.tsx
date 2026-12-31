import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { AppInput } from '../../../components/ui/AppInput'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { Choice } from '../form/types'

interface ChipsProps {
  name: string
  options: readonly Choice[]
  values: readonly string[]
  onChange: (values: string[]) => void
  addPlaceholder: string
}

/** Any number of choices, with room for one of the user's own. */
export function Chips({ name, options, values, onChange, addPlaceholder }: ChipsProps) {
  const [own, setOwn] = useState('')
  const written = values.filter((value) => !options.some((option) => option.value === value))
  const all = [...options, ...written.map((value) => ({ value, label: value }))]
  const toggle = (value: string) =>
    onChange(values.includes(value) ? values.filter((other) => other !== value) : [...values, value])
  const add = () => {
    const value = own.trim()
    if (value && !values.includes(value)) onChange([...values, value])
    setOwn('')
  }

  return (
    <View style={s.wrap}>
      <View style={s.chips}>
        {all.map((option) => (
          <Chip key={option.value} name={name} option={option} isOn={values.includes(option.value)} onPress={toggle} />
        ))}
      </View>
      <View style={s.addRow}>
        <AppInput
          testID={`input-${name}-own`}
          containerStyle={s.addInput}
          placeholder={addPlaceholder}
          value={own}
          onChangeText={setOwn}
          onSubmitEditing={add}
          maxLength={50}
        />
        <Pressable testID={`add-${name}`} accessibilityRole="button" onPress={add} style={s.addButton}>
          <Text style={s.addWord}>أضف</Text>
        </Pressable>
      </View>
    </View>
  )
}

interface ChipProps {
  name: string
  option: Choice
  isOn: boolean
  onPress: (value: string) => void
}

function Chip({ name, option, isOn, onPress }: ChipProps) {
  return (
    <Pressable
      testID={`choice-${name}-${option.value}`}
      accessibilityRole="button"
      accessibilityState={{ selected: isOn }}
      onPress={() => onPress(option.value)}
      style={[s.chip, isOn && s.chipOn]}
    >
      <Ionicons name={isOn ? 'checkmark' : 'add'} size={14} color={isOn ? Colors.white : Colors.textMuted} />
      <Text style={[s.word, isOn && s.wordOn]}>{option.label}</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  wrap: { gap: Spacing.space3 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.space2 },
  chip: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space1,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  chipOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong },
  word: { ...Typography.label.bold, color: Colors.text },
  wordOn: { color: Colors.white },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  addInput: { flex: 1 },
  addButton: {
    minHeight: Spacing.touch,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.paleMint,
  },
  addWord: { ...Typography.body.heavy, color: Colors.primaryStrong },
})
