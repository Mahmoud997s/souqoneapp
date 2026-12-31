import { useRef, useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useWizardKeyboardScroll } from '../../../components/wizard/WizardKeyboardScrollView'
import { Colors } from '../../../constants/colors'
import { PRICE_INPUT, Typography } from '../../../constants/typography'
import { normalizeDigits } from '../../../utils/digits'
import { FIELD_EDGE, look } from './look'

interface PriceInputProps {
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  hasError?: boolean
  /** Shown over the number, for one of two prices that stand side by side. */
  caption?: string
  /** Adds a star after the caption; a price with no caption carries none. */
  isRequired?: boolean
}

const TINT = [Colors.formTint, Colors.surface] as const

/** A price, written large as the ad shows it. */
export function PriceInput({ name, label, value, onChange, hasError, caption, isRequired }: PriceInputProps) {
  const scroll = useWizardKeyboardScroll()
  const input = useRef<React.ComponentRef<typeof TextInput>>(null)
  const [isFocused, setFocused] = useState(false)
  const field = (
    <TextInput
      ref={input}
      testID={`input-${name}`}
      accessibilityLabel={label}
      style={[s.input, caption ? s.inputSmall : s.inputBig]}
      value={value}
      onChangeText={(text) => onChange(normalizeDigits(text))}
      onFocus={() => {
        setFocused(true)
        scroll?.notifyInputFocus(input.current)
      }}
      onBlur={() => setFocused(false)}
      keyboardType="decimal-pad"
      placeholder="0"
      placeholderTextColor={Colors.homeLoadingIcon}
      maxLength={11}
    />
  )
  return (
    <LinearGradient
      colors={TINT}
      style={[s.box, caption ? s.tile : s.wide, isFocused && (caption ? s.focusedTile : s.focused), hasError && look.wrongFill]}
    >
      {caption ? (
        <>
          <Text style={s.caption}>{isRequired ? `${caption} *` : caption}</Text>
          {field}
          <Text style={s.unitSmall}>ر.ع</Text>
        </>
      ) : (
        <View style={s.line}>
          {field}
          <Text style={s.unit}>ر.ع</Text>
        </View>
      )}
    </LinearGradient>
  )
}

const s = StyleSheet.create({
  box: { alignItems: 'center', borderRadius: 18, borderWidth: FIELD_EDGE, borderColor: Colors.homeEdge },
  wide: { alignSelf: 'stretch', paddingTop: 10, paddingBottom: 6 },
  tile: { flex: 1, paddingTop: 10, paddingBottom: 6, paddingHorizontal: 10 },
  focused: { borderColor: Colors.primary, boxShadow: `0px 0px 0px 4px ${Colors.primarySoft12}` },
  focusedTile: { borderColor: Colors.primary },
  caption: { ...Typography.small.bold, color: Colors.cardSecondary },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8 },
  input: { color: Colors.primaryStrong, textAlign: 'center', writingDirection: 'ltr', padding: 0 },
  inputBig: { ...PRICE_INPUT.alone, width: 190, height: 66 },
  inputSmall: { ...PRICE_INPUT.paired, alignSelf: 'stretch', height: 44 },
  unit: { ...Typography.heading.heavy, color: Colors.primaryStrong },
  unitSmall: { ...Typography.small.bold, color: Colors.primaryStrong },
})
