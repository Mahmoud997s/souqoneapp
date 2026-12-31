import { StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { toggled } from '../../../utils/formValues'
import type { Choice, IconName } from '../form/types'
import { AddRow } from './AddRow'
import { ChoiceButton } from './ChoiceButton'
import type { ChoiceProps } from './ChoiceButton'
import { chosenShadow, look } from './look'

interface ChipsProps {
  name: string
  options: readonly Choice[]
  values: readonly string[]
  onChange: (values: string[]) => void
  /** Present where the user may add one of their own. */
  addPlaceholder?: string
}

/** Any number of choices, with room for one of the user's own. */
export function Chips({ name, options, values, onChange, addPlaceholder }: ChipsProps) {
  const written = values.filter((value) => !options.some((option) => option.value === value))
  const all = [...options, ...written.map((value) => ({ value, label: value }))]
  const toggle = (value: string) => onChange(toggled(values, value))
  // A list with no suggestions holds only the user's own words, each removed by its cross.
  const isOwnList = options.length === 0
  const add = (value: string) => {
    if (!values.includes(value)) onChange([...values, value])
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
            icon={isOwnList ? undefined : values.includes(option.value) ? 'check' : 'plus'}
            endIcon={isOwnList ? 'x' : undefined}
            onPress={toggle}
          />
        ))}
      </View>
      {addPlaceholder ? <AddRow name={name} placeholder={addPlaceholder} onAdd={add} /> : null}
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
  endIcon?: IconName
  hasError?: boolean
  onPress: (value: string) => void
}

function Chip({ name, option, isOn, icon, endIcon, hasError, onPress }: ChipProps) {
  return (
    <ChoiceButton name={name} value={option.value} isOn={isOn} onSelect={onPress} style={[s.chip, isOn && s.chipOn, hasError && look.wrong]}>
      {icon ? <FormIcon name={icon} size={14} stroke={2.6} color={isOn ? Colors.white : Colors.cardTitle} /> : null}
      <Text style={[s.word, isOn && s.wordOn]}>{option.label}</Text>
      {endIcon ? <FormIcon name={endIcon} size={14} color={isOn ? Colors.white : Colors.cardTitle} /> : null}
    </ChoiceButton>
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
})
