import { StyleSheet, Text, View } from 'react-native'
import { FormIcon } from '../../../components/ui/FormIcon'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { FormTypography, Typography } from '../../../constants/typography'
import { ChoiceButtons, type ChoiceProps } from './ChoiceButton'
import { look } from './look'

/** A few choices one under another, each with what it means. */
export function ChoiceRows({ name, options, value, onSelect, hasError }: ChoiceProps) {
  return (
    <View style={s.column}>
      <ChoiceButtons
        name={name}
        options={options}
        value={value}
        onSelect={onSelect}
        style={(isOn) => [s.row, isOn && s.rowOn, hasError && look.wrong]}
      >
        {(option, isOn) => (
          <>
            {option.icon ? (
              <View style={s.icon}>
                <FormIcon name={option.icon} size={20} color={Colors.primaryStrong} />
              </View>
            ) : null}
            <View style={s.words}>
              <Text style={s.title}>{option.label}</Text>
              {option.hint ? <Text style={s.hint}>{option.hint}</Text> : null}
            </View>
            {isOn ? (
              <View style={s.dot}>
                <FormIcon name="check" size={12} stroke={3} color={Colors.white} />
              </View>
            ) : null}
          </>
        )}
      </ChoiceButtons>
    </View>
  )
}

const s = StyleSheet.create({
  column: { gap: Spacing.space2 },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    paddingVertical: Spacing.space2,
    paddingHorizontal: Spacing.space3,
    borderRadius: 18,
    borderWidth: 1.3,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  rowOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.formTint },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.cardSoftSurface },
  words: { flex: 1 },
  title: { ...look.words, ...Typography.body.heavy, color: Colors.cardTitle },
  hint: { ...look.words, ...FormTypography.caption.regular, color: Colors.cardSecondary },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryStrong },
})
