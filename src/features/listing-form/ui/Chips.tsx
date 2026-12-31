import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { AppInput } from '../../../components/ui/AppInput'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { Choice, IconName } from '../form/types'
import type { ChoiceProps } from './ChoiceCards'
import { FormButton } from './FormButton'
import { chosenShadow, FIELD_HEIGHT, look } from './look'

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
          <Chip
            key={option.value}
            name={name}
            option={option}
            isOn={values.includes(option.value)}
            icon={values.includes(option.value) ? 'check' : 'plus'}
            onPress={toggle}
          />
        ))}
      </View>
      <View style={s.addRow}>
        <AppInput
          testID={`input-${name}-own`}
          containerStyle={s.addInput}
          surface="form"
          inputWrapStyle={s.addField}
          accessibilityLabel={addPlaceholder}
          placeholder={addPlaceholder}
          value={own}
          onChangeText={setOwn}
          onSubmitEditing={add}
          maxLength={50}
        />
        <FormButton testID={`add-${name}`} title="أضف" variant="mint" onPress={add} />
      </View>
    </View>
  )
}

/** One of a few words, as pills. */
export function Pills({ name, options, value, onSelect, hasError }: ChoiceProps) {
  return (
    <View style={s.chips}>
      {options.map((option) => (
        <Chip key={option.value} name={name} option={option} isOn={option.value === value} hasError={hasError} onPress={onSelect} />
      ))}
    </View>
  )
}

interface ChipProps {
  name: string
  option: Choice
  isOn: boolean
  icon?: IconName
  hasError?: boolean
  onPress: (value: string) => void
}

function Chip({ name, option, isOn, icon, hasError, onPress }: ChipProps) {
  return (
    <Pressable
      testID={`choice-${name}-${option.value}`}
      accessibilityRole="button"
      accessibilityState={{ selected: isOn }}
      onPress={() => onPress(option.value)}
      style={[s.chip, isOn && s.chipOn, hasError && look.wrong]}
    >
      {icon ? <FormIcon name={icon} size={14} stroke={2.6} color={isOn ? Colors.white : Colors.cardTitle} /> : null}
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
    gap: 6,
    paddingHorizontal: Spacing.space4,
    borderRadius: Radius.pill,
    borderWidth: 1.2,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  chipOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong, ...chosenShadow },
  word: { ...Typography.label.bold, color: Colors.cardTitle },
  wordOn: { color: Colors.white },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  addInput: { flex: 1 },
  addField: { minHeight: FIELD_HEIGHT },
})
