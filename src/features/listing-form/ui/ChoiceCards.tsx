import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'
import type { Choice } from '../form/types'
import { cardShadow, look } from './look'
import { Tick } from './Tick'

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
            style={({ pressed }) => [s.card, isOn && s.cardOn, hasError && look.wrong, pressed && s.pressed]}
          >
            {isOn ? <Tick size={20} /> : null}
            {option.icon ? (
              <View style={[s.icon, isOn && s.iconOn]}>
                <FormIcon name={option.icon} size={24} color={isOn ? Colors.white : Colors.primaryStrong} />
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
    gap: 6,
    paddingTop: 14,
    paddingBottom: Spacing.space3,
    paddingHorizontal: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
    ...cardShadow,
  },
  cardOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.formTint },
  pressed: { transform: [{ scale: 0.96 }] },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
    boxShadow: `inset 0px 0px 0px 4px ${Colors.white}, 0px 0px 0px 1.5px ${Colors.formRing}`,
  },
  iconOn: { backgroundColor: Colors.primaryStrong },
  title: { ...Typography.lead.heavy, color: Colors.cardTitle, textAlign: 'center' },
  hint: { ...FormTypography.caption.regular, color: Colors.cardSecondary, textAlign: 'center' },
})
