import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { Choice } from '../form/types'

export interface ChoiceProps {
  name: string
  options: readonly Choice[]
  value: string
  onSelect: (value: string) => void
  hasError?: boolean
}

/** The few big choices a form opens with, side by side, or one under another where each says more. */
export function ChoiceCards({ name, options, value, onSelect, hasError, isStacked }: ChoiceProps & { isStacked?: boolean }) {
  return (
    <View style={isStacked ? s.column : s.row}>
      {options.map((option) => {
        const isOn = option.value === value
        return (
          <Pressable
            key={option.value}
            testID={`choice-${name}-${option.value}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
            onPress={() => onSelect(option.value)}
            style={[s.card, isStacked ? s.wideCard : s.tallCard, isOn && s.cardOn, hasError && s.cardError]}
          >
            {option.icon ? (
              <View style={[s.icon, isOn && s.iconOn]}>
                <Ionicons name={option.icon} size={24} color={isOn ? Colors.white : Colors.primaryStrong} />
              </View>
            ) : null}
            <View style={isStacked ? s.words : s.centredWords}>
              <Text style={[s.title, !isStacked && s.centredText]}>{option.label}</Text>
              {option.hint ? <Text style={[s.hint, !isStacked && s.centredText]}>{option.hint}</Text> : null}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.space2 },
  column: { gap: Spacing.space2 },
  card: {
    alignItems: 'center',
    paddingVertical: Spacing.space3,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  tallCard: { flex: 1, gap: Spacing.space1, paddingHorizontal: Spacing.space1 },
  wideCard: { flexDirection: 'row', gap: Spacing.space3, paddingHorizontal: Spacing.space3 },
  words: { flex: 1, gap: Spacing.space1 },
  centredWords: { alignItems: 'center', gap: Spacing.space1 },
  cardOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.paleMint },
  cardError: { borderColor: Colors.error },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.paleMint,
  },
  iconOn: { backgroundColor: Colors.primaryStrong },
  title: { ...Typography.lead.heavy, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  hint: { ...Typography.tiny.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
  centredText: { textAlign: 'center' },
})
