import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { ChoiceProps } from './ChoiceCards'
import { look, segmentShadow } from './look'

/** One of a few short words, in one bar. */
export function Segmented({ name, options, value, onSelect, hasError }: ChoiceProps) {
  return (
    <View style={[s.bar, hasError && look.wrong]}>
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
    borderWidth: 1.2,
    borderColor: Colors.transparent,
    backgroundColor: Colors.cardSoftSurface,
  },
  segment: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.md },
  segmentOn: { backgroundColor: Colors.primaryStrong, ...segmentShadow },
  word: { ...Typography.label.bold, color: Colors.cardTitle, textAlign: 'center' },
  wordOn: { color: Colors.white },
})
