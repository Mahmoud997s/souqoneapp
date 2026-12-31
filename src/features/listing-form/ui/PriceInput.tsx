import { useRef } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { useWizardKeyboardScroll } from '../../../components/wizard/WizardKeyboardScrollView'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { InputTypography, Typography } from '../../../constants/typography'
import { normalizeDigits } from '../../../utils/digits'

interface PriceInputProps {
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  hasError?: boolean
  /** Shown over the number, for one of two prices that stand side by side. */
  caption?: string
}

/** A price, written large as the ad shows it. */
export function PriceInput({ name, label, value, onChange, hasError, caption }: PriceInputProps) {
  const scroll = useWizardKeyboardScroll()
  const input = useRef<React.ComponentRef<typeof TextInput>>(null)
  return (
    <View style={[s.box, caption ? s.tile : s.wide, hasError && s.boxError]}>
      {caption ? <Text style={s.caption}>{caption}</Text> : null}
      <View style={s.line}>
        <TextInput
          ref={input}
          testID={`input-${name}`}
          accessibilityLabel={label}
          style={[s.input, caption ? s.inputSmall : s.inputBig]}
          value={value}
          onChangeText={(text) => onChange(normalizeDigits(text))}
          onFocus={() => scroll?.notifyInputFocus(input.current)}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={Colors.homeLoadingIcon}
          maxLength={11}
        />
        <Text style={s.unit}>ر.ع</Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  box: {
    alignItems: 'center',
    paddingVertical: Spacing.space2,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.page,
  },
  wide: { alignSelf: 'stretch' },
  tile: { flex: 1 },
  boxError: { borderColor: Colors.error },
  caption: { ...Typography.small.bold, color: Colors.textMuted },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.space2 },
  input: { color: Colors.primaryStrong, textAlign: 'center', writingDirection: 'ltr' },
  inputBig: { ...InputTypography.display.heavy, minWidth: 180, minHeight: 60 },
  inputSmall: { ...InputTypography.headline.heavy, minWidth: 90, minHeight: 44 },
  unit: { ...Typography.title.heavy, color: Colors.primaryStrong },
})
