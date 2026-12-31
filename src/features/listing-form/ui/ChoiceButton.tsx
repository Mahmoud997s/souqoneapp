import { Pressable, type PressableProps } from 'react-native'

interface ChoiceButtonProps extends Pick<PressableProps, 'accessibilityLabel' | 'style' | 'children'> {
  name: string
  value: string
  isOn: boolean
  onSelect: (value: string) => void
}

/** One option of a choice, however it is drawn: what a press does and what a screen reader hears. */
export function ChoiceButton({ name, value, isOn, onSelect, ...drawn }: ChoiceButtonProps) {
  return (
    <Pressable
      testID={`choice-${name}-${value}`}
      accessibilityRole="button"
      accessibilityState={{ selected: isOn }}
      onPress={() => onSelect(value)}
      {...drawn}
    />
  )
}
