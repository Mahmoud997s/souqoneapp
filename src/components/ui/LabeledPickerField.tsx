import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

const CHEVRON = 16

export interface LabeledPickerFieldProps {
  testID: string
  label: string
  displayLabel: string
  hasValue: boolean
  isLoading: boolean
  isDisabled?: boolean
  error?: string
  onPress: () => void
  wrapperStyle?: StyleProp<ViewStyle>
}

/** A field that opens a list, with its label above it like a text field's. */
export function LabeledPickerField({
  testID,
  label,
  displayLabel,
  hasValue,
  isLoading,
  isDisabled = false,
  error,
  onPress,
  wrapperStyle,
}: LabeledPickerFieldProps) {
  return (
    <View style={[s.field, wrapperStyle]}>
      <Text style={s.label} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [s.box, error ? s.boxError : null, isDisabled && s.boxDisabled, pressed && s.boxPressed]}
        onPress={onPress}
      >
        <Text
          style={[s.value, !hasValue && s.placeholder]}
          numberOfLines={1}
          ellipsizeMode="tail"
          maxFontSizeMultiplier={CardSystem.maxFontScale}
        >
          {displayLabel}
        </Text>
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : (
          <Ionicons name="chevron-down" size={CHEVRON} color={error ? Colors.error : Colors.textMuted} />
        )}
      </Pressable>
      {error ? (
        <Text
          testID={`${testID}-error`}
          style={s.error}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={CardSystem.maxFontScale}
        >
          {error}
        </Text>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  field: { gap: 5, width: '100%' },
  label: { ...Typography.small.bold, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  box: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space1,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  boxError: { borderColor: Colors.error, backgroundColor: Colors.dangerBg },
  boxDisabled: { opacity: 0.6, backgroundColor: Colors.neutralBorder },
  boxPressed: { opacity: 0.7 },
  value: { flex: 1, minWidth: 0, ...Typography.body.regular, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  placeholder: { color: Colors.placeholder },
  error: { ...Typography.small.bold, color: Colors.error, textAlign: 'left', writingDirection: 'rtl' },
})
