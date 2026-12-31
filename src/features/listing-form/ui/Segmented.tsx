import { StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { ChoiceButton } from './ChoiceButton'
import type { ChoiceProps } from './ChoiceCards'
import { look, segmentShadow } from './look'

/** One of a few short words, in one bar. */
export function Segmented({ name, options, value, onSelect, hasError }: ChoiceProps) {
  return (
    <View style={[s.bar, hasError && look.wrong]}>
      {options.map((option) => {
        const isOn = option.value === value
        return (
          <ChoiceButton key={option.value} name={name} value={option.value} isOn={isOn} onSelect={onSelect} style={[s.segment, isOn && s.segmentOn]}>
            <Text style={[s.word, isOn && s.wordOn]}>{option.label}</Text>
          </ChoiceButton>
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
