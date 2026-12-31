import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { ChoiceProps } from './ChoiceCards'

/** One of a few short words, in one bar. */
export function Segmented({ name, options, value, onSelect, hasError }: ChoiceProps) {
  return (
    <View style={[s.bar, hasError && s.barError]}>
      {options.map((option) => {
        const isOn = option.value === value
        return (
          <Pressable
            key={option.value}
            testID={`choice-${name}-${option.value}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
            onPress={() => onSelect(option.value)}
            style={[s.segment, isOn && s.segmentOn]}
          >
            <Text style={[s.word, isOn && s.wordOn]}>{option.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: Spacing.space1,
    padding: Spacing.space1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.page,
    backgroundColor: Colors.page,
  },
  barError: { borderColor: Colors.error },
  segment: { flex: 1, minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.md },
  segmentOn: { backgroundColor: Colors.primaryStrong },
  word: { ...Typography.label.bold, color: Colors.text, textAlign: 'center' },
  wordOn: { color: Colors.white },
})
