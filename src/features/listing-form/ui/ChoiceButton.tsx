import { Pressable, type PressableProps } from 'react-native'
import type { Choice } from '../form/types'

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

export interface ChoiceProps {
  name: string
  options: readonly Choice[]
  value: string
  onSelect: (value: string) => void
  hasError?: boolean
}

interface ChoiceButtonsProps extends Pick<ChoiceProps, 'name' | 'options' | 'value' | 'onSelect'> {
  style: (isOn: boolean) => PressableProps['style']
  children: (option: Choice, isOn: boolean) => React.ReactNode
}

/** The buttons of a choice of one, each drawn by `children`. */
export function ChoiceButtons({ name, options, value, onSelect, style, children }: ChoiceButtonsProps) {
  return options.map((option) => {
    const isOn = option.value === value
    return (
      <ChoiceButton key={option.value} name={name} value={option.value} isOn={isOn} onSelect={onSelect} style={style(isOn)}>
        {children(option, isOn)}
      </ChoiceButton>
    )
  })
}
