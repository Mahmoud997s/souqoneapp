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

/** The few big choices a form opens with, side by side. */
export function ChoiceCards({ name, options, value, onSelect, hasError }: ChoiceProps) {
  return (
    <View style={s.row}>
      {options.map((option) => {
        const isOn = option.value === value
        return (
          <Pressable
            key={option.value}
            testID={`choice-${name}-${option.value}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
            onPress={() => onSelect(option.value)}
            style={[s.card, isOn && s.cardOn, hasError && s.cardError]}
          >
            {option.icon ? (
              <View style={[s.icon, isOn && s.iconOn]}>
                <Ionicons name={option.icon} size={24} color={isOn ? Colors.white : Colors.primaryStrong} />
              </View>
            ) : null}
            <Text style={s.title}>{option.label}</Text>
            {option.hint ? <Text style={s.hint}>{option.hint}</Text> : null}
          </Pressable>
        )
      })}
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.space2 },
  card: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.space1,
    paddingVertical: Spacing.space3,
    paddingHorizontal: Spacing.space1,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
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
  title: { ...Typography.lead.heavy, color: Colors.text, textAlign: 'center' },
  hint: { ...Typography.tiny.regular, color: Colors.textMuted, textAlign: 'center' },
})
